/**
 * GET /api/sermon-videos.json → { [sermonId]: enlaceReproducible }
 *
 * Usado por la app móvil: los enlaces «Compartir» de Facebook (facebook.com/share/…, fb.watch/…)
 * solo se pueden convertir al enlace directo del video desde el servidor (ver lib/facebook.ts).
 * No recibe parámetros: solo devuelve los enlaces de las prédicas ya publicadas,
 * así que no sirve como resolvedor abierto. Caché de 1 h en la CDN.
 */
import type { APIRoute } from 'astro';
import { getSermons } from '../../lib/content';

export const prerender = false;

export const GET: APIRoute = async () => {
  const sermons = await getSermons(); // ya resuelve los enlaces «Compartir» (con caché de 12 h)
  const body = Object.fromEntries(sermons.filter((s) => s.facebookUrl).map((s) => [s.id, s.facebookUrl]));
  return new Response(JSON.stringify(body), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
};
