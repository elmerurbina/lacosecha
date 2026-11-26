/**
 * Peticiones de oración (equivalente a PrayerForm.astro).
 * - Validación local; la base de datos vuelve a validar con CHECKs y triggers.
 * - Antispam: tiempo mínimo de llenado y máximo 3 envíos por hora desde el dispositivo
 *   (además del límite global del servidor).
 * - Consentimiento explícito; se guarda `consent: true` solo si la persona lo aceptó.
 */
import { SUPABASE_ANON_KEY, SUPABASE_URL, isConfigured } from './config';
import { getJSON, setJSON } from './storage';

export const LIMITS = { nameMax: 80, contactMax: 120, requestMin: 10, requestMax: 1500, perHour: 3, minFillMs: 3000 };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[\d\s()-]{7,20}$/;
const SENT_KEY = 'lc-prayer-sent';

export interface PrayerInput {
  name: string;
  contact: string;
  request: string;
  isPrivate: boolean;
  consent: boolean;
}

export type PrayerErrors = Partial<Record<'name' | 'contact' | 'request' | 'consent', string>>;

export function validatePrayer(input: PrayerInput): PrayerErrors {
  const errors: PrayerErrors = {};
  const request = input.request.trim();
  const contact = input.contact.trim();
  if (input.name.trim().length > LIMITS.nameMax) errors.name = `El nombre no puede superar ${LIMITS.nameMax} caracteres.`;
  if (request.length < LIMITS.requestMin) errors.request = 'Por favor escribe tu petición (mínimo 10 caracteres).';
  else if (request.length > LIMITS.requestMax) errors.request = 'La petición no puede superar 1500 caracteres.';
  if (contact && (contact.length > LIMITS.contactMax || (!EMAIL.test(contact) && !PHONE.test(contact)))) {
    errors.contact = 'Ingresa un correo o número de teléfono válido.';
  }
  if (!input.consent) errors.consent = 'Debes aceptar el uso de la información para enviar tu petición.';
  return errors;
}

export async function recentSends(now = Date.now()): Promise<number[]> {
  const list = (await getJSON<number[]>(SENT_KEY)) ?? [];
  return Array.isArray(list) ? list.filter((t) => typeof t === 'number' && now - t < 3600_000) : [];
}

export type SubmitResult = 'ok' | 'not-configured' | 'rate-limited' | 'local-limit' | 'network';

export const RESULT_MESSAGES: Record<SubmitResult, string> = {
  ok: 'Gracias. Tu petición fue recibida y estaremos orando por ti. 🙏',
  'not-configured': 'El envío en línea estará disponible muy pronto. Mientras tanto, puedes enviarnos tu petición por WhatsApp.',
  'rate-limited': 'Estamos recibiendo muchas peticiones en este momento. Intenta de nuevo en unos minutos.',
  'local-limit': 'Has enviado varias peticiones recientemente. Intenta de nuevo más tarde o escríbenos por WhatsApp.',
  network: 'No pudimos enviar tu petición. Revisa tu conexión e intenta de nuevo, o escríbenos por WhatsApp.',
};

/** Envía una petición ya validada. `startedAt` es cuándo se abrió el formulario. */
export async function submitPrayer(input: PrayerInput, startedAt: number, fetcher: typeof fetch = fetch): Promise<SubmitResult> {
  // Envíos instantáneos (automatizados) reciben un «éxito» silencioso, igual que en el sitio.
  if (Date.now() - startedAt < LIMITS.minFillMs) return 'ok';
  const sent = await recentSends();
  if (sent.length >= LIMITS.perHour) return 'local-limit';
  if (!isConfigured) return 'not-configured';
  try {
    const res = await fetcher(`${SUPABASE_URL}/rest/v1/prayer_requests`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        name: input.name.trim() || null,
        contact: input.contact.trim() || null,
        request: input.request.trim(),
        is_private: input.isPrivate,
        consent: true,
      }),
    });
    if (!res.ok) return res.status === 429 ? 'rate-limited' : 'network';
    await setJSON(SENT_KEY, [...sent, Date.now()]);
    return 'ok';
  } catch {
    return 'network';
  }
}
