/**
 * Enlaces de YouTube → reproductor embebido (youtube-nocookie.com, modo de privacidad mejorada).
 *
 * Acepta los formatos habituales: watch?v=, youtu.be/, shorts/, live/, embed/ (y m./music.),
 * con tiempo de inicio opcional (?t=90, ?t=1m30s, ?start=90).
 * Sin URL API a propósito: el mismo archivo se usa en la app móvil (mobile/src/lib/youtube.ts).
 */
export interface YouTubeLink {
  id: string;
  /** Segundos desde el inicio. */
  start?: number;
}

const ID = /^[A-Za-z0-9_-]{11}$/;
const HOSTS = /^(?:www\.|m\.|music\.)?youtube\.com$|^(?:www\.)?youtube-nocookie\.com$|^youtu\.be$/i;

function toSeconds(v: string | undefined): number | undefined {
  if (!v) return undefined;
  if (/^\d+$/.test(v)) return Number(v) || undefined;
  const m = v.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i);
  if (!m || !(m[1] || m[2] || m[3])) return undefined;
  return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) || undefined;
}

export function isYouTubeHost(host: string): boolean {
  return HOSTS.test(host);
}

export function parseYouTubeUrl(raw: string | null | undefined): YouTubeLink | null {
  const m = (raw ?? '').trim().match(/^https:\/\/([^/?#:]+)(\/[^?#]*)?(?:\?([^#]*))?(?:#(.*))?$/i);
  if (!m || !isYouTubeHost(m[1])) return null;
  const host = m[1].toLowerCase();
  const path = m[2] ?? '/';
  const params = new Map<string, string>();
  for (const part of `${m[3] ?? ''}&${m[4] ?? ''}`.split('&')) {
    const [k, v = ''] = part.split('=');
    if (k && !params.has(k)) {
      try { params.set(k, decodeURIComponent(v)); } catch { params.set(k, v); }
    }
  }

  let id: string | undefined;
  if (host === 'youtu.be') id = path.split('/')[1];
  else if (path === '/watch') id = params.get('v');
  else id = path.match(/^\/(?:shorts|live|embed|v)\/([^/]+)/)?.[1];

  if (!id || !ID.test(id)) return null;
  const start = toSeconds(params.get('t') ?? params.get('start'));
  return start ? { id, start } : { id };
}

/** Enlace normal del video (para abrirlo en YouTube). */
export const youtubeWatchUrl = (l: YouTubeLink) =>
  `https://www.youtube.com/watch?v=${l.id}${l.start ? `&t=${l.start}s` : ''}`;

/** Reproductor embebido; `autoplay` porque solo se carga cuando la persona toca «reproducir». */
export const youtubeEmbedSrc = (l: YouTubeLink, autoplay = true) =>
  `https://www.youtube-nocookie.com/embed/${l.id}?playsinline=1&rel=0${autoplay ? '&autoplay=1' : ''}${l.start ? `&start=${l.start}` : ''}`;

/** Miniatura pública del video (se usa como portada si no se subió una). */
export const youtubeThumb = (l: YouTubeLink) => `https://i.ytimg.com/vi/${l.id}/hqdefault.jpg`;
