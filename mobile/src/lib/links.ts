/** Apertura segura de enlaces externos (WhatsApp, teléfono, correo, mapas, redes). */
import { Alert, Linking } from 'react-native';
import { track, type TrackDetail } from './analytics';

const SAFE_SCHEMES = /^(https:|tel:|mailto:|geo:|whatsapp:)/i;

export async function openLink(url: string, detail?: TrackDetail, path?: string): Promise<void> {
  if (!SAFE_SCHEMES.test(url)) return;
  if (detail) void track('click', detail, path);
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('No se pudo abrir el enlace', 'Verifica que tengas una aplicación instalada para abrirlo.');
  }
}
