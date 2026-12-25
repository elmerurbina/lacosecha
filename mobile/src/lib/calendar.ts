/**
 * Lógica de calendario (equivalente a WeekCalendar.astro y Calendar.astro del sitio).
 * Funciones puras para poder probarlas sin interfaz.
 */
import type { ChurchEvent, Schedule } from './types';
import { DAY_NAMES, TZ, addDays, isoDate, nowInManagua, startOfWeek, toMin } from './utils';

export type CalendarItem = {
  id: string;
  title: string;
  description?: string;
  date: string;
  time?: string;
  location?: string;
  image?: string | null;
  media?: ChurchEvent['media'];
  cover?: string | null;
  recurring?: boolean;
};

/** Paleta por reunión: el color acompaña a la reunión, no a su posición en pantalla. */
export const PALETTE = ['#e3a92b', '#e07a5f', '#6fbf8e', '#64a6e8', '#b79cf0', '#e58fb6', '#4fc3c7'];

export const sortSchedules = (items: Schedule[]) =>
  [...items].sort((a, b) => a.day - b.day || a.time.localeCompare(b.time));

/** Duración visual aproximada de una reunión (min). */
export const durationOf = (s: Schedule) => (s.featured ? 120 : 90);

/** Días de la semana actual (domingo a sábado) en hora de Nicaragua. */
export function currentWeek(now: Date = new Date()) {
  const t = nowInManagua(now);
  const today = new Date(Date.UTC(t.year, t.month, t.date));
  return {
    todayDow: t.dow,
    days: Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today);
      d.setUTCDate(today.getUTCDate() - t.dow + i);
      return { dow: i, date: d.getUTCDate(), month: d.getUTCMonth(), year: d.getUTCFullYear() };
    }),
  };
}

/** Enlace «Agregar a Google Calendar» con la próxima fecha de la reunión, repitiéndose cada semana. */
export function gcalLink(s: Schedule, address: string, now: Date = new Date()): string {
  const t = nowInManagua(now);
  let diff = (s.day - t.dow + 7) % 7;
  if (diff === 0 && toMin(s.time) <= t.minutes) diff = 7;
  const d = new Date(Date.UTC(t.year, t.month, t.date + diff));
  const p = (n: number) => String(n).padStart(2, '0');
  const ymd = `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}`;
  const st = toMin(s.time);
  const en = st + durationOf(s);
  const hm = (m: number) => `${p(Math.floor(m / 60) % 24)}${p(m % 60)}00`;
  const params: Record<string, string> = {
    action: 'TEMPLATE',
    text: `${s.title} · La Cosecha`,
    dates: `${ymd}T${hm(st)}/${ymd}T${hm(en)}`,
    ctz: TZ,
    recur: 'RRULE:FREQ=WEEKLY',
    details: `${s.description ?? ''}\nComunidad Evangélica La Cosecha`.trim(),
    location: address,
  };
  const qs = Object.entries(params).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
  return `https://calendar.google.com/calendar/render?${qs}`;
}

/** Enlace «Agregar a Google Calendar» para un evento con fecha. */
export function gcalEventLink(e: ChurchEvent): string {
  const p = (n: number) => String(n).padStart(2, '0');
  const ymd = e.date.replace(/-/g, '');
  let dates: string;
  if (e.time) {
    const st = toMin(e.time);
    const en = st + 120;
    const hm = (m: number) => `${p(Math.floor(m / 60) % 24)}${p(m % 60)}00`;
    dates = `${ymd}T${hm(st)}/${ymd}T${hm(Math.min(en, 23 * 60 + 59))}`;
  } else {
    const [y, m, d] = e.date.split('-').map(Number);
    const next = new Date(Date.UTC(y, m - 1, d + 1));
    dates = `${ymd}/${next.getUTCFullYear()}${p(next.getUTCMonth() + 1)}${p(next.getUTCDate())}`;
  }
  const params: Record<string, string> = {
    action: 'TEMPLATE',
    text: `${e.title} · La Cosecha`,
    dates,
    ctz: TZ,
    details: `${e.description ?? ''}\nComunidad Evangélica La Cosecha`.trim(),
    location: e.location ?? 'Juigalpa, Chontales, Nicaragua',
  };
  const qs = Object.entries(params).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
  return `https://calendar.google.com/calendar/render?${qs}`;
}

/** Actividades de un día: eventos con esa fecha y, opcionalmente, los cultos semanales de ese día. */
export function itemsOn(d: Date, events: ChurchEvent[], schedules: Schedule[], includeRecurring: boolean): CalendarItem[] {
  const day = isoDate(d);
  const list: CalendarItem[] = events.filter((e) => e.date === day).map((e) => ({ ...e }));
  if (includeRecurring) {
    schedules
      .filter((s) => s.day === d.getDay())
      .forEach((s) => list.push({ id: `${s.id}-${day}`, title: s.title, description: s.description, date: day, time: s.time, recurring: true }));
  }
  return list.sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''));
}

/** Cuadrícula mensual de 6 semanas (42 días) que comienza en domingo. */
export function monthGrid(cursor: Date): Date[] {
  const start = startOfWeek(new Date(cursor.getFullYear(), cursor.getMonth(), 1));
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export function weekDays(cursor: Date): Date[] {
  const start = startOfWeek(cursor);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** Próximos eventos (desde hoy en Nicaragua), ordenados por fecha. */
export function upcomingEvents(events: ChurchEvent[], limit = 3, now: Date = new Date()) {
  const today = nowInManagua(now).iso;
  return [...events].filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, limit);
}

/** Texto accesible de una reunión: "Culto principal, Domingo a las 5:30 PM". */
export const scheduleLabel = (s: Schedule, time: string) => `${s.title}, ${DAY_NAMES[s.day]} a las ${time}`;

/** Nota de oración como franja: lunes a viernes si así lo dice el texto, si no toda la semana. */
export const noteSpan = (note?: string) =>
  note && /lunes a viernes/i.test(note) ? { from: 1, to: 5 } : { from: 0, to: 6 };
