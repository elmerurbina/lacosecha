/**
 * Configuración pública de la app.
 *
 * Los valores vienen de `expo.extra` en app.json. La clave de Supabase es la clave
 * pública ("anon"/"publishable"): los permisos reales los imponen las políticas RLS.
 * NUNCA colocar aquí la clave secreta (de servicio) de Supabase.
 */
import Constants from 'expo-constants';

type Extra = { supabaseUrl?: string; supabaseAnonKey?: string; siteUrl?: string };
const extra = (Constants.expoConfig?.extra ?? {}) as Extra;

export const SUPABASE_URL = (extra.supabaseUrl ?? '').replace(/\/$/, '');
export const SUPABASE_ANON_KEY = extra.supabaseAnonKey ?? '';
/** Dominio del sitio web; se usa para las imágenes locales del sitio y el aviso de privacidad. */
export const SITE_URL = (extra.siteUrl ?? 'https://comunidadlacosecha.com').replace(/\/$/, '');
export const PRIVACY_URL = `${SITE_URL}/privacidad`;
export const TERMS_URL = `${SITE_URL}/terminos`;

export const isConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/** Convierte rutas del sitio ("/images/x.jpg") en URL absolutas; deja intactas las URL completas. */
export function resolveUrl(src?: string | null): string | null {
  if (!src) return null;
  if (/^https:\/\//i.test(src)) return src; // solo HTTPS (el tráfico sin cifrar está bloqueado)
  if (src.startsWith('/')) return `${SITE_URL}${src}`;
  return null;
}
