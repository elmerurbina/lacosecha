/**
 * Notificaciones del «Salmo del día» (Android).
 *
 * - Nunca se pide el permiso al abrir la app: la persona lo activa con el botón
 *   «Recibir el salmo cada día» o desde Ajustes.
 * - Se guarda solo el token de Expo del teléfono (no identifica a la persona) con
 *   public.register_push_device() en Supabase. Al desactivarlas se borra del servidor.
 * - El envío lo hace la base de datos con el servicio de Expo → Firebase Cloud Messaging.
 */
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';
import { SUPABASE_ANON_KEY, SUPABASE_URL, isConfigured } from './config';
import { getJSON, setJSON } from './storage';

export const CHANNEL_ID = 'salmo-del-dia';
const PREF_KEY = 'lc-push';
const TOKEN_RE = /^Expo(nent)?PushToken\[[A-Za-z0-9_-]+\]$/;

type Pref = { enabled: boolean; token?: string | null };
export type PushStatus = 'enabled' | 'disabled' | 'denied' | 'unsupported';
export type EnableResult = 'enabled' | 'denied' | 'error' | 'unsupported';

/** Solo Android y solo si la compilación incluyó Firebase (app.config.ts pone pushEnabled = false sin google-services.json). */
export const pushSupported = () =>
  Platform.OS === 'android' && isConfigured && (Constants.expoConfig?.extra as { pushEnabled?: boolean } | undefined)?.pushEnabled !== false;

/** Abre en primer plano un banner con el salmo (si la app está abierta). */
export function configureForegroundHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
    }),
  });
}

/** El canal debe existir antes de pedir el permiso (Android 13+) y del primer envío. */
export async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Salmo del día',
    description: 'Un salmo y una reflexión cada día de parte de la iglesia.',
    importance: AndroidImportance.HIGH,
    lightColor: '#E3A92B',
  });
}

async function rpc(fn: 'register_push_device' | 'unregister_push_device', body: Record<string, string>): Promise<void> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json', Prefer: 'return=minimal',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${fn}: HTTP ${res.status}`);
}

async function getToken(): Promise<string> {
  const projectId = (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId;
  const { data } = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
  if (typeof data !== 'string' || !TOKEN_RE.test(data)) throw new Error('token inválido');
  return data;
}

const readPref = async (): Promise<Pref> => (await getJSON<Pref>(PREF_KEY)) ?? { enabled: false };

export async function getPushStatus(): Promise<PushStatus> {
  if (!pushSupported()) return 'unsupported';
  const pref = await readPref();
  if (!pref.enabled) return 'disabled';
  try {
    const { status } = await Notifications.getPermissionsAsync();
    return status === 'granted' ? 'enabled' : 'denied';
  } catch {
    return 'disabled';
  }
}

/** Pide el permiso, obtiene el token y lo registra. */
export async function enablePush(): Promise<EnableResult> {
  if (!pushSupported()) return 'unsupported';
  try {
    await ensureChannel();
    let { status, canAskAgain } = await Notifications.getPermissionsAsync();
    if (status !== 'granted' && canAskAgain !== false) ({ status } = await Notifications.requestPermissionsAsync());
    if (status !== 'granted') return 'denied';
    const token = await getToken();
    await rpc('register_push_device', { p_token: token, p_platform: 'android' });
    await setJSON(PREF_KEY, { enabled: true, token } satisfies Pref);
    return 'enabled';
  } catch {
    return 'error';
  }
}

/** Deja de recibir notificaciones y borra el token del servidor. */
export async function disablePush(): Promise<void> {
  const pref = await readPref();
  await setJSON(PREF_KEY, { enabled: false, token: null } satisfies Pref);
  if (pref.token && pushSupported()) {
    try { await rpc('unregister_push_device', { p_token: pref.token }); } catch { /* sin red: el servidor lo descarta a los 6 meses */ }
  }
}

/**
 * Al abrir la app: si la persona las activó, renueva el registro (el token puede cambiar
 * y así el servidor sabe que la app sigue instalada). Nunca pide permisos ni lanza errores.
 */
export async function syncPushRegistration(): Promise<void> {
  if (!pushSupported()) return;
  try {
    const pref = await readPref();
    if (!pref.enabled) return;
    await ensureChannel();
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') return;
    const token = await getToken();
    await rpc('register_push_device', { p_token: token, p_platform: 'android' });
    if (pref.token && pref.token !== token) await rpc('unregister_push_device', { p_token: pref.token }).catch(() => {});
    if (pref.token !== token) await setJSON(PREF_KEY, { enabled: true, token } satisfies Pref);
  } catch {
    /* sin conexión: se intenta la próxima vez */
  }
}

/** Ruta interna a la que lleva una notificación (solo rutas de la propia app). */
export function notificationRoute(data: unknown): string | null {
  const url = (data as { url?: unknown } | null | undefined)?.url;
  if (typeof url !== 'string') return null;
  return /^\/salmo(\?id=[0-9a-f-]{36})?$/.test(url) ? url : null;
}
