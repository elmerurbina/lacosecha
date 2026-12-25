/**
 * Galería de un registro (ministerio, evento o anuncio): fotos, videos MP4 y videos de YouTube.
 * El mismo archivo se usa en la app móvil (copia exacta en src/lib/media.ts del sitio y de mobile/).
 */
import type { MediaItem } from './types';
import { parseYouTubeUrl, youtubeThumb } from './youtube';

type WithMedia = { media?: MediaItem[] | null; image?: string | null; cover?: string | null };

/** Elementos en el orden del panel; si el registro es anterior a la galería, su única imagen. */
export function mediaOf(r: WithMedia): MediaItem[] {
  const list = (Array.isArray(r.media) ? r.media : []).filter((m) => m?.url && (m.type !== 'youtube' || parseYouTubeUrl(m.url)));
  return list.length ? list : r.image ? [{ url: r.image, type: 'image' }] : [];
}

/** Elemento elegido como portada (o el primero). */
export const coverOf = (r: WithMedia, media = mediaOf(r)): MediaItem | null => media.find((m) => m.url === r.cover) ?? media[0] ?? null;

/** Imagen fija del elemento: la foto o la miniatura de YouTube. Un MP4 no tiene. */
export function stillOf(m: MediaItem | null | undefined): string | null {
  if (!m || m.type === 'video') return null;
  if (m.type === 'image') return m.url;
  const yt = parseYouTubeUrl(m.url);
  return yt ? youtubeThumb(yt) : null;
}

export const isVideo = (m: MediaItem) => m.type !== 'image';

/** «3 fotos y 1 video» */
export function mediaSummary(media: MediaItem[]): string {
  const v = media.filter(isVideo).length, p = media.length - v;
  return [p ? `${p} ${p === 1 ? 'foto' : 'fotos'}` : '', v ? `${v} ${v === 1 ? 'video' : 'videos'}` : ''].filter(Boolean).join(' y ');
}
