/**
 * Estadísticas anónimas de uso (RF-35), las mismas que registra el sitio web:
 * pantallas vistas y toques en botones de contacto/redes. Sin datos personales:
 * solo un identificador aleatorio del dispositivo (generado por la app, reiniciable)
 * y otro por sesión. La persona puede desactivarlas en Ajustes.
 */
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';
import { SUPABASE_ANON_KEY, SUPABASE_URL, isConfigured } from './config';
import { getJSON, removeKeys, setJSON } from './storage';

const OPT_OUT_KEY = 'lc-analytics-off';
const VISITOR_KEY = 'lc-vid';

let enabled: boolean | null = null;
let visitorId: string | null = null;
const sessionId = safeUUID();

function safeUUID(): string | null {
  try {
    return Crypto.randomUUID();
  } catch {
    return null;
  }
}

export async function isAnalyticsEnabled(): Promise<boolean> {
  if (enabled === null) enabled = !(await getJSON<boolean>(OPT_OUT_KEY));
  return enabled;
}

export async function setAnalyticsEnabled(on: boolean): Promise<void> {
  enabled = on;
  await setJSON(OPT_OUT_KEY, !on);
  if (!on) {
    visitorId = null;
    await removeKeys([VISITOR_KEY]);
  }
}

async function getVisitorId(): Promise<string | null> {
  if (visitorId) return visitorId;
  visitorId = await getJSON<string>(VISITOR_KEY);
  if (!visitorId) {
    visitorId = safeUUID();
    if (visitorId) await setJSON(VISITOR_KEY, visitorId);
  }
  return visitorId;
}

export type TrackDetail = 'whatsapp' | 'phone' | 'email' | 'maps' | 'facebook' | 'instagram' | 'tiktok' | 'gcal' | (string & {});

/** Registra una interacción. Falla en silencio y nunca bloquea la interfaz. */
export async function track(kind: 'page_view' | 'click', detail?: TrackDetail, path = '/app'): Promise<void> {
  if (__DEV__ || !isConfigured || !(await isAnalyticsEnabled())) return;
  try {
    await fetch(`${SUPABASE_URL}/rest/v1/interactions`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        kind,
        detail: (detail ?? (kind === 'page_view' ? `app-${Platform.OS}` : null))?.slice(0, 300) ?? null,
        path: path.slice(0, 200),
        visitor_id: await getVisitorId(),
        session_id: sessionId,
      }),
    });
  } catch {
    /* sin conexión: se ignora */
  }
}
