/**
 * Configuración dinámica: toma todo de app.json y agrega el archivo de Firebase
 * (google-services.json) que necesitan las notificaciones push en Android.
 *
 * - En EAS Build: variable de entorno de tipo archivo GOOGLE_SERVICES_JSON (recomendado), o
 * - en local: el archivo mobile/google-services.json.
 * Sin el archivo la app compila igual, pero no ofrece las notificaciones (extra.pushEnabled = false).
 * Ver mobile/NOTIFICACIONES.md.
 */
import fs from 'fs';
import path from 'path';
import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => {
  const local = path.join(__dirname, 'google-services.json');
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON || (fs.existsSync(local) ? './google-services.json' : undefined);
  return {
    ...config,
    android: { ...config.android, ...(googleServicesFile ? { googleServicesFile } : {}) },
    extra: { ...config.extra, pushEnabled: Boolean(googleServicesFile) },
  } as ExpoConfig;
};
