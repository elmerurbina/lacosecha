/**
 * Acceso al contenido publicado (equivalente a src/lib/content.ts del sitio).
 *
 * Lee de Supabase (PostgREST) con la clave pública; RLS solo deja ver lo publicado.
 * Cada consulta se guarda en el dispositivo para mostrarse sin conexión
 * (ver hooks/useContent.ts). Si no hay red ni copia guardada se usan los datos de seed.ts.
 */
import { SITE_URL, SUPABASE_ANON_KEY, SUPABASE_URL, isConfigured, resolveUrl } from './config';
import { parseFacebookUrl } from './facebook';
import * as seed from './seed';
import type {
  AboutSection, Announcement, CellGroup, ChurchEvent, GalleryItem, MediaItem, Ministry, Psalm, Schedule, Sermon, SiteInfo,
} from './types';

const TIMEOUT = 12_000;

export async function request<T>(table: string, query: string, fetcher: typeof fetch = fetch): Promise<T[]> {
  if (!isConfigured) throw new Error('not-configured');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    const res = await fetcher(`${SUPABASE_URL}/rest/v1/${table}?${query}`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`${table}: HTTP ${res.status}`);
    return (await res.json()) as T[];
  } finally {
    clearTimeout(timer);
  }
}

type Settings = Partial<SiteInfo> & { prayerNote?: string };

// Varias pantallas piden los ajustes a la vez: una sola consulta en vuelo.
let settingsInFlight: Promise<Settings> | null = null;
function getSettings(): Promise<Settings> {
  if (!settingsInFlight) {
    settingsInFlight = request<{ data: Settings }>('site_settings', 'select=data&id=eq.1')
      .then((rows) => rows[0]?.data ?? {})
      .finally(() => { setTimeout(() => { settingsInFlight = null; }, 1000); });
  }
  return settingsInFlight;
}

/** Une los ajustes del panel con los datos de respaldo (los vacíos no sobrescriben). */
export function mergeSiteInfo(s: Settings): SiteInfo {
  const clean = Object.fromEntries(Object.entries(s).filter(([, v]) => v !== null && v !== '')) as Settings;
  return {
    ...seed.siteInfo, ...clean, social: { ...seed.siteInfo.social, ...(clean.social ?? {}) },
    // El nombre de respaldo solo acompaña al número/correo de respaldo (nunca a uno distinto del panel).
    phoneContact: clean.phone ? clean.phoneContact : seed.siteInfo.phoneContact,
    emailContact: clean.email ? clean.emailContact : seed.siteInfo.emailContact,
  };
}

const imageFields = <T extends object>(row: T, keys: (keyof T)[]): T => {
  const out = { ...row };
  for (const k of keys) (out as Record<string, unknown>)[k as string] = resolveUrl(out[k] as string | null | undefined);
  return out;
};

/** Enlaces reproducibles de Facebook por prédica (GET /api/sermon-videos.json del sitio). Nunca falla. */
export async function sermonVideoLinks(fetcher: typeof fetch = fetch): Promise<Record<string, string>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetcher(`${SITE_URL}/api/sermon-videos.json`, { signal: controller.signal });
    if (!res.ok) return {};
    const data = (await res.json()) as unknown;
    if (!data || typeof data !== 'object') return {};
    // Solo se aceptan enlaces https de Facebook.
    return Object.fromEntries(
      Object.entries(data as Record<string, unknown>).filter(
        (e): e is [string, string] => typeof e[1] === 'string' && parseFacebookUrl(e[1]) !== null,
      ),
    );
  } catch {
    return {};
  } finally {
    clearTimeout(timer);
  }
}

type SermonRow = Sermon & { video_url?: string | null; facebook_url?: string | null; audio_url?: string | null; youtube_url?: string | null };

/** Fila de `sermons` → Sermon. Con select=* funciona antes y después de la migración 006 (audio y YouTube). */
export const toSermon = (r: SermonRow): Sermon => ({
  id: r.id, title: r.title, description: r.description ?? undefined, preacher: r.preacher ?? undefined, date: r.date,
  cover: resolveUrl(r.cover),
  videoUrl: resolveUrl(r.videoUrl ?? r.video_url),
  facebookUrl: r.facebookUrl ?? r.facebook_url ?? null,
  audioUrl: resolveUrl(r.audioUrl ?? r.audio_url),
  youtubeUrl: r.youtubeUrl ?? r.youtube_url ?? null,
});

/** Resuelve las direcciones de la galería. select=* funciona antes y después de las migraciones 005 y 011. */
const withMedia = <T extends { image?: string | null; cover?: string | null; media?: MediaItem[] }>(r: T): T => ({
  ...imageFields(r, ['image', 'cover']),
  media: (r.media ?? []).map((x) => ({ ...x, url: resolveUrl(x.url) ?? x.url })),
});

export const loaders = {
  async site(): Promise<SiteInfo> {
    const info = mergeSiteInfo(await getSettings());
    if (!info.heroImage || info.heroImage === seed.siteInfo.heroImage) {
      const hero = await request<{ image: string }>('gallery', 'select=image&category=eq.hero&published=eq.true&order=created_at.desc&limit=1').catch(() => []);
      if (hero[0]?.image) info.heroImage = hero[0].image;
    }
    return imageFields(info, ['heroImage', 'logo']);
  },
  async prayerNote(): Promise<string> {
    return (await getSettings()).prayerNote ?? seed.prayerNote;
  },
  async schedules(): Promise<Schedule[]> {
    const rows = await request<Schedule>('schedules', 'select=id,title,day,time,description,featured&published=eq.true&order=day,time');
    return rows.map((r) => ({ ...r, time: r.time.slice(0, 5) }));
  },
  async about(): Promise<AboutSection[]> {
    const rows = await request<AboutSection>('about_sections', 'select=id,eyebrow,title,subtitle,body,list,image&order=position');
    return rows.map((r) => imageFields(r, ['image']));
  },
  async ministries(): Promise<Ministry[]> {
    const rows = await request<Ministry>('ministries', 'select=*&published=eq.true&order=position');
    return rows.map((m) => ({
      ...withMedia(m),
      leaders: m.leaders ?? [],
      activities: m.activities ?? [],
    }));
  },
  async cells(): Promise<CellGroup[]> {
    const rows = await request<CellGroup>('cell_groups', 'select=id,title,host,description,meeting,image,lat,lng&published=eq.true&order=position');
    return rows.map((r) => imageFields(r, ['image']));
  },
  async events(): Promise<ChurchEvent[]> {
    const rows = await request<ChurchEvent>('events', 'select=*&published=eq.true&order=date');
    return rows.map((r) => ({ ...withMedia(r), time: r.time?.slice(0, 5) }));
  },
  async announcements(): Promise<Announcement[]> {
    const rows = await request<Announcement>('announcements', 'select=*&published=eq.true&order=date.desc');
    return rows.map(withMedia);
  },
  async gallery(): Promise<GalleryItem[]> {
    const rows = await request<GalleryItem>('gallery', 'select=id,title,description,image,featured&published=eq.true&category=in.(general,destacada)&order=created_at.desc');
    return rows.map((r) => imageFields(r, ['image']));
  },
  async sermons(): Promise<Sermon[]> {
    const rows = (await request<SermonRow>('sermons', 'select=*&published=eq.true&order=date.desc')).map(toSermon);
    // Los enlaces «Compartir» de Facebook los resuelve el sitio web (igual que en /predicas).
    const resolved = rows.some((r) => r.facebookUrl) ? await sermonVideoLinks() : {};
    return rows.map((r) => ({ ...r, facebookUrl: (r.facebookUrl && resolved[r.id]) || r.facebookUrl }));
  },
  async psalms(): Promise<Psalm[]> {
    // RLS solo entrega los publicados de hoy o antes (hora de Nicaragua).
    // Si la migración 008 aún no se ejecutó (tabla inexistente → 404), no es un error de conexión: no hay salmos.
    return request<Psalm>('daily_psalms', 'select=id,date,reference,text,reflection&published=eq.true&order=date.desc&limit=60')
      .catch((e: Error) => { if (/HTTP 404$/.test(e.message)) return []; throw e; });
  },
};

export type ContentKey = keyof typeof loaders;
export type ContentMap = { [K in ContentKey]: Awaited<ReturnType<(typeof loaders)[K]>> };

const withImages = <T extends object>(rows: T[], keys: (keyof T)[]) => rows.map((r) => imageFields(r, keys));

/** Datos de respaldo (con las rutas de imagen ya resueltas). */
export const fallbacks: ContentMap = {
  site: imageFields(seed.siteInfo, ['heroImage', 'logo']),
  prayerNote: seed.prayerNote,
  schedules: seed.schedules,
  about: withImages(seed.aboutSections, ['image']),
  ministries: seed.ministries.map((m) => imageFields(m, ['image', 'cover'])),
  cells: withImages(seed.cellGroups, ['image']),
  events: seed.events,
  announcements: withImages(seed.announcements, ['image']),
  gallery: withImages(seed.gallery, ['image']),
  sermons: seed.sermons,
  psalms: [],
};
