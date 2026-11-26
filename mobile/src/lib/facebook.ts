/**
 * Enlaces de Facebook → reproductor embebido (copia adaptada de src/lib/facebook.ts del sitio).
 *
 * El reproductor de Facebook (plugins/video.php) solo acepta enlaces directos a un video.
 * Los enlaces «Compartir» (facebook.com/share/…, fb.watch/…) se resuelven siguiendo las
 * redirecciones; si no se puede, la prédica se abre en la app de Facebook.
 */
export type FacebookKind = 'video' | 'post' | 'share' | 'unknown';

export interface FacebookLink {
  kind: FacebookKind;
  href: string;
  videoId?: string;
}

const FB_HOSTS = /^(?:www\.|m\.|web\.|mbasic\.)?facebook\.com$|^fb\.watch$/i;

export const isFacebookHost = (host: string) => FB_HOSTS.test(host);

/** Extrae protocolo, host, ruta y query sin depender de la API URL (incompleta en Hermes). */
function splitUrl(raw: string) {
  const m = raw.trim().match(/^(https?):\/\/([^/?#:]+)(?::\d+)?([^?#]*)(\?[^#]*)?/i);
  if (!m) return null;
  return { protocol: m[1].toLowerCase(), host: m[2].toLowerCase(), path: m[3] || '/', search: m[4] ?? '' };
}

function queryParam(search: string, key: string): string | undefined {
  const m = search.match(new RegExp(`[?&]${key}=([^&]*)`));
  return m ? decodeURIComponent(m[1]) : undefined;
}

export function parseFacebookUrl(raw: string): FacebookLink | null {
  const u = splitUrl(raw);
  if (!u || u.protocol !== 'https' || !isFacebookHost(u.host)) return null;
  const { path, search } = u;
  const href = raw.trim();

  if (/^fb\.watch$/i.test(u.host) || /^\/share\//.test(path)) return { kind: 'share', href };

  const id =
    path.match(/\/videos\/(?:[^/]+\/)?(\d{6,})/)?.[1] ??
    path.match(/^\/reel\/(\d{6,})/)?.[1] ??
    (/^\/(?:watch|video\.php|watch\/live)\/?$/.test(path) ? queryParam(search, 'v') : undefined);
  if (id && /^\d{6,}$/.test(id)) {
    const official = path.match(/^\/[^/]+\/videos\/(?:[^/]+\/)?\d{6,}/)?.[0];
    return {
      kind: 'video',
      videoId: id,
      href: official ? `https://www.facebook.com${official}/` : `https://www.facebook.com/watch/?v=${id}`,
    };
  }

  if (/\/posts\/|^\/permalink\.php|^\/story\.php|^\/groups\/[^/]+\/permalink\//.test(path)) {
    return { kind: 'post', href: `https://www.facebook.com${path}${search}` };
  }
  return { kind: 'unknown', href };
}

/** URL del reproductor (video) o de la publicación (post con video). */
export function facebookEmbedSrc(link: FacebookLink): string {
  const href = encodeURIComponent(link.href);
  return link.kind === 'post'
    ? `https://www.facebook.com/plugins/post.php?href=${href}&show_text=false&width=560`
    : `https://www.facebook.com/plugins/video.php?href=${href}&show_text=false&width=560&autoplay=true`;
}

/**
 * Resuelve enlaces «Compartir» / fb.watch: la red del teléfono sigue las redirecciones,
 * así que basta leer la URL final o la etiqueta og:url. Solo se consulta facebook.com.
 */
export async function resolveFacebookUrl(raw: string, fetcher: typeof fetch = fetch): Promise<FacebookLink | null> {
  const first = parseFacebookUrl(raw);
  if (!first || first.kind === 'video' || first.kind === 'post') return first;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetcher(first.href, { headers: { 'Accept-Language': 'es' }, signal: controller.signal });
    clearTimeout(timer);
    const final = res.url ? parseFacebookUrl(res.url) : null;
    if (final && (final.kind === 'video' || final.kind === 'post')) return final;
    if (res.ok) {
      const html = (await res.text()).slice(0, 400_000);
      const og = html.match(/<meta[^>]+property="og:url"[^>]+content="([^"]+)"/i)?.[1]?.replace(/&amp;/g, '&');
      const parsed = og ? parseFacebookUrl(og) : null;
      if (parsed && (parsed.kind === 'video' || parsed.kind === 'post')) return parsed;
    }
  } catch {
    /* sin red o Facebook no respondió */
  }
  return first;
}
