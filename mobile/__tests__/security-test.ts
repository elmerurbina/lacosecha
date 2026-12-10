/// <reference types="node" />
/**
 * Seguridad y cumplimiento de Google Play (se verifican en cada `npm test`):
 * secretos, tráfico cifrado, permisos, enlaces, WebViews y coherencia del aviso de privacidad.
 */
import fs from 'fs';
import path from 'path';
import { Linking } from 'react-native';
import { openLink } from '../src/lib/links';
import { privacySections, termsSections } from '../src/lib/legal';
import { fallbacks } from '../src/lib/content';
import { validatePrayer, LIMITS } from '../src/lib/prayer';

const ROOT = path.join(__dirname, '..');
const app = JSON.parse(fs.readFileSync(path.join(ROOT, 'app.json'), 'utf8')).expo;

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? sourceFiles(p) : /\.(ts|tsx|json)$/.test(e.name) ? [p] : [];
  });
}
const shipped = [...sourceFiles(path.join(ROOT, 'src')), path.join(ROOT, 'app.json'), path.join(ROOT, 'eas.json')];
const read = (f: string) => fs.readFileSync(f, 'utf8');

describe('secretos', () => {
  it('no hay claves privadas en el código que se publica', () => {
    for (const f of shipped) {
      const s = read(f);
      expect({ f, hit: /service_role|sb_secret_|-----BEGIN [A-Z ]*PRIVATE KEY/.test(s) }).toEqual({ f, hit: false });
      // Un JWT con rol service_role tendría esta forma; la clave pública de Supabase es «sb_publishable_…».
      expect({ f, hit: /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\./.test(s) }).toEqual({ f, hit: false });
    }
  });

  it('solo se usa la clave pública (publishable) de Supabase', () => {
    expect(app.extra.supabaseAnonKey).toMatch(/^sb_publishable_/);
  });

  it('la cuenta de servicio de Google Play y los keystores no se suben al repositorio', () => {
    const ignore = read(path.join(ROOT, '.gitignore'));
    expect(ignore).toContain('google-play-service-account.json');
    expect(ignore).toMatch(/\*\.keystore|\*\.jks/);
  });
});

describe('tráfico cifrado', () => {
  it('no hay URLs http:// en el código de la app', () => {
    for (const f of shipped) {
      const urls = read(f).match(/http:\/\/[^\s'"`)]+/g) ?? [];
      // Los espacios de nombres XML (schemas.android.com) no son conexiones.
      expect({ f, urls: urls.filter((u) => !u.startsWith('http://schemas.')) }).toEqual({ f, urls: [] });
    }
  });

  it('el tráfico sin cifrar está bloqueado en Android', () => {
    const props = app.plugins.find((p: unknown) => Array.isArray(p) && p[0] === 'expo-build-properties')[1];
    expect(props.android.usesCleartextTraffic).toBe(false);
  });

  it('las URLs del sitio, Supabase y el contenido de respaldo son HTTPS', () => {
    expect(app.extra.supabaseUrl).toMatch(/^https:\/\//);
    expect(app.extra.siteUrl).toMatch(/^https:\/\//);
    const urls = JSON.stringify(fallbacks).match(/\b[a-z]+:\/\/[^"\\]+/g) ?? [];
    expect(urls.filter((u) => !u.startsWith('https://'))).toEqual([]);
  });
});

describe('permisos y manifiesto (Google Play)', () => {
  const blocked: string[] = app.android.blockedPermissions;
  it('solo declara permisos normales (sin aviso al usuario)', () => {
    // MODIFY_AUDIO_SETTINGS: lo usa el reproductor de prédicas en audio; es un permiso «normal».
    expect(app.android.permissions).toEqual(['android.permission.MODIFY_AUDIO_SETTINGS']);
  });
  it.each([
    'ACCESS_FINE_LOCATION', 'ACCESS_COARSE_LOCATION', 'ACCESS_BACKGROUND_LOCATION', 'CAMERA', 'RECORD_AUDIO',
    'READ_EXTERNAL_STORAGE', 'WRITE_EXTERNAL_STORAGE', 'READ_MEDIA_IMAGES', 'READ_MEDIA_VIDEO', 'READ_MEDIA_AUDIO',
    'SYSTEM_ALERT_WINDOW', 'FOREGROUND_SERVICE', 'FOREGROUND_SERVICE_MEDIA_PLAYBACK', 'FOREGROUND_SERVICE_MICROPHONE',
    'READ_PHONE_STATE', 'RECEIVE_BOOT_COMPLETED',
  ])('bloquea %s', (perm) => {
    expect(blocked).toContain(`android.permission.${perm}`);
  });
  it('bloquea el identificador de publicidad', () => {
    expect(blocked).toContain('com.google.android.gms.permission.AD_ID');
  });
  it('el audio y el video no usan reproducción en segundo plano ni micrófono', () => {
    const audio = app.plugins.find((p: unknown) => Array.isArray(p) && p[0] === 'expo-audio')[1];
    expect(audio).toMatchObject({ microphonePermission: false, recordAudioAndroid: false, enableBackgroundPlayback: false, enableBackgroundRecording: false });
    const video = app.plugins.find((p: unknown) => Array.isArray(p) && p[0] === 'expo-video')[1];
    expect(video.supportsBackgroundPlayback).toBe(false);
  });
  it('las notificaciones están permitidas (salmo del día) con su ícono y canal', () => {
    expect(blocked).not.toContain('android.permission.POST_NOTIFICATIONS');
    const notif = app.plugins.find((p: unknown) => Array.isArray(p) && p[0] === 'expo-notifications')[1];
    expect(notif).toMatchObject({ defaultChannel: 'salmo-del-dia', icon: './assets/notification-icon.png' });
    // Ícono de notificación: PNG de 96×96 (blanco sobre transparente, regla de Android).
    const png = fs.readFileSync(path.join(ROOT, notif.icon));
    expect(png.readUInt32BE(16)).toBe(96);
    expect(png.readUInt32BE(20)).toBe(96);
    expect(png[25]).toBe(6); // color type RGBA
  });
  it('la clave privada de Firebase (FCM V1) no se sube al repositorio', () => {
    const ignore = read(path.join(ROOT, '.gitignore'));
    expect(ignore).toContain('*firebase-adminsdk*.json');
    expect(fs.readdirSync(ROOT).filter((f) => /firebase-adminsdk|service-account/i.test(f) && !/^google-play-service-account\.json$/.test(f))).toEqual([]);
  });
  it('no permite copias de seguridad de los datos de la app', () => {
    expect(app.android.allowBackup).toBe(false);
  });
  it('apunta a un nivel de API aceptado por Google Play (35 o superior)', () => {
    const props = app.plugins.find((p: unknown) => Array.isArray(p) && p[0] === 'expo-build-properties')[1];
    expect(props.android.targetSdkVersion ?? 36).toBeGreaterThanOrEqual(35);
  });
  it('tiene identificador de paquete y versión', () => {
    expect(app.android.package).toMatch(/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/);
    expect(app.android.versionCode).toBeGreaterThanOrEqual(1);
  });
});

describe('enlaces externos', () => {
  beforeEach(() => { jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined); });
  afterEach(() => jest.restoreAllMocks());

  it.each(['javascript:alert(1)', 'intent://x#Intent;end', 'file:///data/data/x', 'http://inseguro.com', 'content://x', 'data:text/html,x'])(
    'rechaza %s', async (url) => {
      await openLink(url);
      expect(Linking.openURL).not.toHaveBeenCalled();
    },
  );
  it.each(['https://comunidadlacosecha.com', 'tel:+50557893565', 'mailto:a@b.com', 'https://wa.me/50557893565'])('permite %s', async (url) => {
    await openLink(url);
    expect(Linking.openURL).toHaveBeenCalledWith(url);
  });
});

describe('WebViews', () => {
  it('ningún WebView permite acceso a archivos, contenido mixto ni geolocalización', () => {
    const files = shipped.filter((f) => read(f).includes('<WebView'));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const s = read(f);
      const count = (s.match(/<WebView/g) ?? []).length;
      expect({ f, file: (s.match(/allowFileAccess=\{false\}/g) ?? []).length }).toEqual({ f, file: count });
      expect({ f, mixed: (s.match(/mixedContentMode="never"/g) ?? []).length }).toEqual({ f, mixed: count });
      expect({ f, origin: (s.match(/originWhitelist=\{\['https:\/\/\*'/g) ?? []).length }).toEqual({ f, origin: count });
      expect({ f, nav: (s.match(/onShouldStartLoadWithRequest=/g) ?? []).length }).toEqual({ f, nav: count });
      expect(s).not.toMatch(/injectedJavaScript|allowUniversalAccessFromFileURLs|allowFileAccessFromFileURLs/);
    }
  });
});

describe('entradas del formulario de oración', () => {
  it('rechaza textos fuera de los límites', () => {
    expect(validatePrayer({ name: 'x'.repeat(LIMITS.nameMax + 1), contact: '', request: 'Oren por mi familia', isPrivate: true, consent: true }).name).toBeTruthy();
    expect(validatePrayer({ name: '', contact: '', request: 'x'.repeat(LIMITS.requestMax + 1), isPrivate: true, consent: true }).request).toBeTruthy();
    expect(validatePrayer({ name: '', contact: '', request: 'Oren por mi familia', isPrivate: true, consent: false }).consent).toBeTruthy();
  });
});

describe('aviso de privacidad y términos', () => {
  const org = { name: 'Iglesia', address: 'Dirección', city: 'Juigalpa', email: 'correo@ejemplo.com' };
  const privacy = JSON.stringify(privacySections(org));
  const terms = JSON.stringify(termsSections(org));

  it('es idéntico al del sitio web (salvo el encabezado)', () => {
    const body = (f: string) => read(f).replace(/\r\n/g, '\n').replace(/^\/\*\*[\s\S]*?\*\/\s*/, '');
    expect(body(path.join(ROOT, 'src/lib/legal.ts'))).toBe(body(path.join(ROOT, '../src/lib/legal.ts')));
  });

  it.each([
    'Peticiones de oración', 'Estadísticas anónimas', 'identificadores aleatorios', 'tres (3) meses', 'dos (2) años',
    'YouTube', 'Facebook', 'Google Maps', 'Supabase', 'Ley N.º 787', 'menores de 13 años', 'desactivar las estadísticas',
    'Notificaciones del salmo del día', 'Firebase Cloud Messaging', 'Expo', 'seis (6) meses',
  ])('el aviso menciona «%s»', (text) => {
    expect(privacy).toContain(text);
  });

  it('el aviso coincide con los permisos: no se recopila ubicación, cámara ni micrófono', () => {
    expect(privacy).toMatch(/ubicación/);
    expect(privacy).toMatch(/cámara o al micrófono/);
  });

  it.each(['Términos de servicio de YouTube', 'No es un servicio de emergencias', 'Uso permitido', 'Nicaragua'])('los términos incluyen «%s»', (text) => {
    expect(terms).toContain(text);
  });

  it('todos los enlaces legales son https o mailto', () => {
    const links = [...privacySections(org), ...termsSections(org)].flatMap((s) => s.blocks)
      .flatMap((b) => (typeof b === 'object' && 'links' in b ? b.links.map((l) => l.url) : []));
    expect(links.length).toBeGreaterThan(3);
    for (const u of links) expect(u).toMatch(/^(https:\/\/|mailto:)/);
  });
});
