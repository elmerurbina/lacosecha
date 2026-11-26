import type { SiteInfo } from './types';

export const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
export const DAY_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
export const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

/** Zona horaria de la iglesia. Todos los horarios se muestran en hora de Nicaragua. */
export const TZ = 'America/Managua';
/** Nicaragua no usa horario de verano: UTC-6 todo el año. */
const MANAGUA_OFFSET_MIN = -6 * 60;

const pad = (n: number) => String(n).padStart(2, '0');

/** "17:30" → "5:30 PM" */
export function formatTime(t?: string | null): string {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return '';
  return `${((h + 11) % 12) + 1}:${pad(m)} ${h >= 12 ? 'PM' : 'AM'}`;
}

/** "2025-12-20" → "20 de diciembre de 2025" */
export function formatDate(d: string): string {
  const [y, m, day] = d.split('-').map(Number);
  if (!y || !m || !day) return d;
  return `${day} de ${MONTH_NAMES[m - 1].toLowerCase()} de ${y}`;
}

/** "HH:mm" → minutos desde la medianoche */
export const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

/**
 * Fecha y hora actuales en Nicaragua, sin depender de la zona horaria del teléfono
 * ni del soporte de Intl en el motor JS.
 */
export function nowInManagua(now: Date = new Date()) {
  const local = new Date(now.getTime() + MANAGUA_OFFSET_MIN * 60_000);
  return {
    iso: `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())}`,
    year: local.getUTCFullYear(),
    month: local.getUTCMonth(),
    date: local.getUTCDate(),
    dow: local.getUTCDay(),
    minutes: local.getUTCHours() * 60 + local.getUTCMinutes(),
  };
}

/** Fecha local (Date) → "YYYY-MM-DD" */
export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** "YYYY-MM-DD" → Date local a medianoche */
export const parseDate = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (d: Date, n: number) => {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
};
export const startOfWeek = (d: Date) => addDays(d, -d.getDay());

export function hasCoords(c: unknown): c is { lat: number; lng: number } {
  const o = c as { lat?: unknown; lng?: unknown } | null | undefined;
  return !!o && o.lat !== null && o.lng !== null && o.lat !== undefined && o.lng !== undefined
    && Number.isFinite(Number(o.lat)) && Number.isFinite(Number(o.lng))
    && Math.abs(Number(o.lat)) <= 90 && Math.abs(Number(o.lng)) <= 180;
}

export const coordsLink = (lat: number, lng: number) =>
  `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
export const directionsLink = (lat: number, lng: number) =>
  `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
export const mapEmbed = (lat: number, lng: number, zoom = 16) =>
  `https://maps.google.com/maps?q=${lat},${lng}&z=${zoom}&output=embed`;

export const WHATSAPP_GREETING =
  '¡Hola! Me gustaría recibir información sobre la Comunidad Evangélica La Cosecha.';

export const links = (s: SiteInfo) => {
  const where = encodeURIComponent(`${s.address}, Nicaragua`);
  const loc = hasCoords(s.location) ? s.location : null;
  return {
    whatsapp: `https://wa.me/${s.whatsapp}?text=${encodeURIComponent(WHATSAPP_GREETING)}`,
    phone: `tel:${s.phone.replace(/\s/g, '')}`,
    email: `mailto:${s.email}`,
    maps: loc ? coordsLink(loc.lat, loc.lng) : `https://www.google.com/maps/search/?api=1&query=${where}`,
    directions: loc ? directionsLink(loc.lat, loc.lng) : `https://www.google.com/maps/dir/?api=1&destination=${where}`,
    mapEmbed: loc ? mapEmbed(loc.lat, loc.lng, 17) : `https://maps.google.com/maps?q=${where}&z=16&output=embed`,
  };
};

/** "https://www.instagram.com/c.e.lacosecha" → "@c.e.lacosecha" */
export const socialHandle = (url: string, fallback: string) => {
  const m = url.match(/(?:instagram|tiktok)\.com\/@?([\w.]+)/i);
  return m ? `@${m[1]}` : fallback;
};
