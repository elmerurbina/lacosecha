# La Cosecha — App móvil (documentación técnica)

App Android (y compatible con iOS) de la **Comunidad Evangélica La Cosecha**, hecha con
**React Native + Expo SDK 58 + Expo Router**. Es la versión móvil de la parte pública del sitio
`comunidadlacosecha.com`: lee el mismo contenido de Supabase que se edita en el panel administrativo,
así que cualquier cambio en el panel aparece en la web y en la app sin publicar una nueva versión.

> La documentación de funcionalidades y el material para la ficha de Google Play están en
> [`FUNCIONALIDADES.md`](FUNCIONALIDADES.md). El Salmo del día con notificaciones push (Firebase, EAS, pruebas y
> publicación de la versión 1.1.0) está en [`NOTIFICACIONES.md`](NOTIFICACIONES.md).

---

## 1. Requisitos

| Herramienta | Versión |
|---|---|
| Node.js | 22 o superior (probado con 24) |
| npm | 11+ |
| Java (JDK) | 17 (solo para compilar en local) |
| Android SDK | platform 37, build-tools 37 (solo para compilar en local) |
| Cuenta Expo (EAS) | para compilar y firmar en la nube (recomendado) |

## 2. Comandos

```bash
cd mobile
npm install
npm start               # servidor de desarrollo (Expo); requiere un "development build"
npm run android         # compila e instala en un emulador/dispositivo (expo run:android)
npm test                # pruebas unitarias, de componentes y de navegación (Jest)
npm run typecheck       # TypeScript estricto
npx eslint .            # lint (eslint-config-expo)
npm run doctor          # expo-doctor: dependencias y configuración
npm run build:preview   # APK de prueba en EAS (instalable directo)
npm run build:web-apk   # APK firmado para el botón «Descargar app» del sitio
npm run build:android   # AAB de producción en EAS (para Google Play)
npm run submit:android  # sube el último AAB a Google Play (pista interna, borrador)
```

> La app usa módulos nativos (expo-video, WebView), por eso no funciona en **Expo Go**:
> usa `npm run android` o un *development build* (`eas build --profile development`).

## 3. Arquitectura

```
mobile/
├── app.json                 Configuración de Expo (paquete, permisos, íconos, plugins, Supabase)
├── eas.json                 Perfiles de compilación/envío (development, preview, web, production)
├── assets/                  Ícono, ícono adaptativo (frente, fondo, monocromo) y splash
├── store/                   Ícono 512×512 y gráfico de funciones 1024×500 para Google Play
├── src/
│   ├── app/                 Rutas (Expo Router: cada archivo es una pantalla)
│   │   ├── _layout.tsx      Raíz: fuentes, splash, pila de navegación, estadísticas por pantalla
│   │   ├── (tabs)/          Pestañas: Inicio, Horarios, Eventos, Prédicas, Más
│   │   ├── quienes-somos.tsx, ministerios.tsx, celulas.tsx, contacto.tsx, oracion.tsx
│   │   ├── privacidad.tsx   Aviso de privacidad dentro de la app (requisito de Play)
│   │   ├── terminos.tsx     Términos y condiciones
│   │   └── ajustes.tsx      Estadísticas on/off, borrar caché, versión
│   ├── components/          UI (tarjetas, calendario, reproductores de video y audio, mapa, formulario…)
│   ├── hooks/useContent.ts  Datos con caché sin conexión (stale-while-revalidate)
│   ├── hooks/useMediaActive.ts  Pausa videos y audios al cambiar de pestaña o salir de la app
│   └── lib/                 Lógica sin interfaz (probada con Jest)
│       ├── config.ts        URL/clave pública de Supabase y dominio del sitio (desde app.json → extra)
│       ├── content.ts       Consultas PostgREST (equivalente a src/lib/content.ts de la web)
│       ├── seed.ts          Datos de respaldo (copia de src/data/seed.ts de la web)
│       ├── calendar.ts      Semana actual, cuadrícula mensual, enlaces de Google Calendar
│       ├── facebook.ts      Enlaces de Facebook → reproductor embebido
│       ├── youtube.ts       Enlaces de YouTube → reproductor youtube-nocookie (copia del sitio)
│       ├── legal.ts         Textos del aviso de privacidad y los términos (copia exacta del sitio)
│       ├── prayer.ts        Validación y envío de peticiones de oración
│       ├── analytics.ts     Estadísticas anónimas (misma tabla `interactions` que la web)
│       ├── links.ts         Apertura segura de enlaces externos
│       ├── storage.ts       AsyncStorage sin excepciones
│       └── theme.ts, utils.ts, types.ts, sermons.ts
└── __tests__/               240 pruebas (lógica, caché, componentes, navegación, seguridad, accesibilidad)
```

### Correspondencia web → app

| Web (Astro) | App |
|---|---|
| `/` (index.astro) | Pestaña **Inicio** |
| `/horarios` (WeekCalendar + mapa) | Pestaña **Horarios** (`WeekSchedule`, `MapEmbed`) |
| `/eventos` (Calendar, anuncios, galería) | Pestaña **Eventos** (`EventCalendar`, `AnnouncementList`, `Gallery`) |
| `/predicas` (SermonCard) | Pestaña **Prédicas** (`SermonCard`: MP4 nativo, YouTube, Facebook y audio MP3 con `AudioPlayer`) |
| `/quienes-somos`, `/ministerios`, `/celulas`, `/contacto` | Pantallas del menú **Más** |
| `PrayerForm.astro` (`/contacto#oracion`) | Pantalla **Petición de oración** |
| `/privacidad`, `/terminos` (`lib/legal.ts`) | Pantallas **Aviso de privacidad** y **Términos y condiciones** (mismo texto) |
| `lib/lightbox.ts` | `MediaViewer` (visor de fotos y videos a pantalla completa) |
| `supabase-client.ts → track()` | `lib/analytics.ts` (con opción de desactivar) |

El panel administrativo (`/admin`) **no** forma parte de la app: es solo para el equipo.

### Datos y modo sin conexión

1. `useContent(clave)` muestra al instante lo último guardado (memoria → AsyncStorage → `seed.ts`).
2. En segundo plano consulta Supabase (`/rest/v1/<tabla>`, solo filas `published=true`, protegido por RLS),
   actualiza la pantalla y guarda la respuesta en el dispositivo (`lc-cache:v1:<clave>`).
3. Si falla la red se muestra el aviso «Sin conexión» y se conserva la copia guardada.
4. Cada pantalla permite **deslizar hacia abajo para actualizar**. Una consulta reciente (< 60 s) no se repite.
5. Las imágenes se guardan en disco con `expo-image` (`cachePolicy="disk"`).
6. Las rutas relativas del sitio (`/images/...`) se convierten a `https://comunidadlacosecha.com/images/...`.

### Videos de Facebook guardados como «Compartir»

Los enlaces `facebook.com/share/…` / `fb.watch/…` solo se pueden convertir al enlace directo del video desde un
servidor. Por eso el sitio expone `GET https://comunidadlacosecha.com/api/sermon-videos.json`
(`src/pages/api/sermon-videos.json.ts`): devuelve `{ idPrédica: enlaceReproducible }` solo para prédicas publicadas,
sin parámetros de entrada (no es un resolvedor abierto) y con caché de 1 h. La app lo consulta al cargar las prédicas;
si no responde, intenta resolverlo en el teléfono y, como último recurso, abre el video en Facebook.

### Prédicas: video, YouTube, Facebook y audio

Cada prédica puede tener (columnas de `sermons`): `video_url` (MP4 subido), `youtube_url`, `facebook_url` y
`audio_url` (MP3 subido). Las dos últimas columnas nuevas las crea `supabase/006_sermon_audio_youtube.sql`.
La app consulta `select=*`, así que funciona antes y después de ejecutar esa migración.

| Medio | Cómo se reproduce en la app |
|---|---|
| MP4 | `expo-video` con controles nativos y pantalla completa; se descarga solo al tocar «reproducir». |
| YouTube | Miniatura (`i.ytimg.com`) con botón; al tocar, WebView con el reproductor oficial de `youtube-nocookie.com` dentro de un `<iframe>` servido con `baseUrl` del sitio (YouTube exige *Referer*; sin él muestra el error 153). |
| Facebook | Igual que antes (fachada + `plugins/video.php`). |
| MP3 | `expo-audio` (`AudioPlayer`): reproducir/pausar, barra de progreso táctil, ±15 s y tiempo. Si la prédica también tiene video, el audio aparece debajo («Escuchar el audio»). Un solo audio a la vez. |

**Sin reproducción en segundo plano**: al cambiar de pestaña o salir de la app se pausa todo (`useMediaActive`):
`expo-video`/`expo-audio` con `pause()`, YouTube con `pauseVideo` por `postMessage` (`enablejsapi=1`, conserva la
posición) y Facebook vuelve a su portada. Así lo exigen las condiciones del reproductor de YouTube, y la app no necesita
`FOREGROUND_SERVICE_MEDIA_PLAYBACK` ni notificaciones (`expo-audio` con `enableBackgroundPlayback: false`,
`recordAudioAndroid: false`, `microphonePermission: false`).

### Escrituras

Solo dos, ambas permitidas por RLS para el rol `anon` e iguales a las de la web:

- `prayer_requests` (INSERT): validación local + CHECKs/trigger de la base; antispam: tiempo mínimo
  de llenado (3 s), máximo 3 envíos por hora por dispositivo y límite global del servidor (HTTP 429).
- `interactions` (INSERT `page_view` / `click`): ruta con prefijo `/app/...` y `detail = app-android`
  en las vistas, para distinguir la app de la web en las métricas del panel. No se envía en desarrollo
  (`__DEV__`) ni si la persona las desactivó en Ajustes.

### Configuración (Supabase y dominio)

Se leen de `app.json → expo.extra`:

```json
"extra": {
  "supabaseUrl": "https://<proyecto>.supabase.co",
  "supabaseAnonKey": "<clave pública anon/publishable>",
  "siteUrl": "https://comunidadlacosecha.com"
}
```

Es la misma clave pública que usa el sitio (`.env.example`). **Nunca** pongas la `service_role` key en la app:
todo lo que va en el APK/AAB es público. Los permisos reales los imponen las políticas RLS.

### Seguridad

- Solo HTTPS (`usesCleartextTraffic=false`); los WebViews usan `mixedContentMode="never"`,
  `allowFileAccess=false` y una lista blanca de navegación:
  - mapa: solo `google.com/maps … output=embed`; todo lo demás se abre en Google Maps;
  - reproductor de Facebook: solo `facebook.com`, `fbcdn.net`, `facebook.net`;
  - reproductor de YouTube: solo `youtube(-nocookie).com/embed/…`; el logo y «Ver en YouTube» se abren en la app de YouTube.
- Solo se aceptan URLs `https://` de contenido (`resolveUrl`); los enlaces de YouTube se validan (ID de 11 caracteres)
  y se escapan dentro del HTML del WebView.
- `openLink` solo abre esquemas `https:`, `tel:`, `mailto:`, `geo:`, `whatsapp:`.
- `allowBackup=false`: el identificador anónimo y la caché no viajan a copias de seguridad.
- Sin cuentas, sin tokens de usuario, sin datos sensibles guardados en el dispositivo.
- Notificaciones: el token de Expo se registra con funciones `security definer` (`register_push_device` /
  `unregister_push_device`); la tabla `push_devices` no tiene políticas de lectura, así que nadie puede listar los tokens
  con la clave pública. El envío solo lo pueden iniciar pg_cron o un administrador (`admin_send_psalm`). La app solo
  navega a rutas propias (`/salmo?id=<uuid>`) desde una notificación (`notificationRoute`). La clave privada FCM V1 se
  guarda en EAS, nunca en el repositorio (`*firebase-adminsdk*.json` en `.gitignore`).
- `security-test.ts` verifica en cada `npm test`: que no haya claves secretas ni JWT en el código, que no haya URLs `http://`,
  los permisos bloqueados, la configuración de audio/video, los esquemas de `openLink`, los atributos de todos los WebViews
  y que el aviso de privacidad de la app sea idéntico al del sitio.
- `npm audit --omit=dev`: sin vulnerabilidades altas ni críticas. Quedan avisos moderados de `minimatch`/`glob` dentro de las
  herramientas de línea de comandos de Expo (`@expo/fingerprint`), que no se incluyen en la app; se resuelven al actualizar Expo.

## 4. Cumplimiento de Google Play (checklist técnico)

| Requisito | Cómo se cumple |
|---|---|
| **Nivel de API objetivo** | `targetSdkVersion 36` (Android 16), `compileSdk 37`, `minSdk 24` (por defecto en Expo SDK 58 / RN 0.88). |
| **Formato AAB** | Perfil `production` de EAS → `app-bundle`. |
| **Firma** | EAS genera y guarda la clave de subida; activar **Play App Signing** en Play Console. |
| **versionCode** | `appVersionSource: remote` + `autoIncrement` en EAS: cada build de producción sube el número. |
| **Permisos mínimos** | Permisos normales (`INTERNET`, `ACCESS_NETWORK_STATE`, `WAKE_LOCK`, `MODIFY_AUDIO_SETTINGS`, y los de Firebase Cloud Messaging) más **`POST_NOTIFICATIONS`** (v1.1.0), que solo se pide cuando la persona toca «Activar notificaciones», después de crear el canal «Salmo del día». Se bloquean explícitamente (`blockedPermissions`) ubicación, cámara, micrófono, almacenamiento, medios, `SYSTEM_ALERT_WINDOW`, `VIBRATE`, `RECEIVE_BOOT_COMPLETED`, servicios en primer plano y `AD_ID`. |
| **Servicios en primer plano** | `expo-video` con `supportsBackgroundPlayback: false` y `expo-audio` con `enableBackgroundPlayback: false` → no se declara `FOREGROUND_SERVICE_MEDIA_PLAYBACK` (evita el formulario de declaración). |
| **YouTube** | Reproductor oficial embebido (sin descargar ni extraer el video, sin ocultar anuncios ni marca) y pausa al salir de la pantalla: cumple las condiciones de YouTube. Los términos enlazan las condiciones de YouTube y la política de Google. |
| **ID de publicidad** | No se usa; `AD_ID` bloqueado. En Play Console responder «No» a «¿Usa el ID de publicidad?». |
| **Edge-to-edge (Android 15+)** | RN 0.88 dibuja de borde a borde; las pantallas usan `react-native-safe-area-context`, la barra de pestañas y los encabezados aplican los márgenes. |
| **Gesto «atrás» predictivo** | `predictiveBackGestureEnabled: true` (`enableOnBackInvokedCallback`). |
| **Política de privacidad** | En la app (Más → Aviso de privacidad) y en `https://comunidadlacosecha.com/privacidad`; mismo texto (`lib/legal.ts`). Términos en Más → Términos y condiciones y `/terminos`. |
| **Eliminación de datos** | No hay cuentas. Ajustes ofrece desactivar estadísticas (borra el ID), borrar caché y un correo para solicitar eliminación de peticiones. |
| **Accesibilidad** | Áreas táctiles ≥ 48 dp, `accessibilityRole/Label/State` en controles, regiones `live` en errores y estados, íconos decorativos ocultos a TalkBack. `accessibility-test.tsx` recorre las 14 pantallas y exige rol y nombre en cada control y descripción en cada imagen, y comprueba el contraste WCAG AA (≥ 4.5:1) de todos los colores de texto. La barra del audio es «ajustable» (TalkBack: deslizar arriba/abajo = ±15 s). |
| **Tamaño** | `enableMinifyInReleaseBuilds` (R8) y `enableShrinkResourcesInReleaseBuilds`. |
| **Contenido generado por usuarios** | Las peticiones de oración **no se publican**; solo las lee el equipo pastoral. No aplica la política de UGC. |

## 5. Publicar en Google Play (paso a paso)

1. **Cuenta de desarrollador** en Google Play Console (cuota única). Si es cuenta personal nueva,
   Google exige una **prueba cerrada con al menos 12 testers durante 14 días** antes de producción;
   una cuenta de organización (la iglesia) no tiene ese requisito.
2. **EAS**: `npx eas-cli@latest login` y en `mobile/`: `npx eas-cli@latest init --id <id del proyecto en expo.dev>` (agrega `extra.eas.projectId` a `app.json`). Los scripts `build:*` y `submit:*` ya usan `npx eas-cli@latest`, no hace falta instalarlo.
3. **Primer build**: `npm run build:android`. EAS pedirá crear la clave de firma: aceptar (queda guardada en EAS).
4. En Play Console: **Crear app** → nombre «La Cosecha», idioma Español (Latinoamérica), App, Gratis.
5. Subir el primer `.aab` **a mano** (Pruebas → Prueba interna → Crear versión) y activar **Play App Signing**.
6. Completar **Contenido de la app** con lo indicado en `FUNCIONALIDADES.md` (privacidad, seguridad de los datos,
   anuncios, clasificación, público objetivo, acceso a la app, ID de publicidad, apps gubernamentales/financieras/salud: No).
7. Completar la **Ficha de Play Store** (textos, ícono `store/play-icon-512.png`, gráfico `store/feature-graphic-1024x500.png`
   y al menos 2 capturas de teléfono — ver la sección de capturas en `FUNCIONALIDADES.md`).
8. Para envíos automáticos posteriores: crear una **cuenta de servicio** de Google Cloud con acceso a Play Console,
   guardar el JSON como `mobile/google-play-service-account.json` (está en `.gitignore`) y usar `npm run submit:android`.
9. Promover la versión: Prueba interna → Cerrada → Producción.

### Nuevas versiones

- Cambios de **contenido** (horarios, eventos, prédicas…): no requieren nueva versión, se editan en el panel.
- Cambios de **código**: subir `version` en `app.json` (ej. `1.0.1`), `npm run build:android`, `npm run submit:android`.
  El `versionCode` lo incrementa EAS.

### APK del sitio web

La portada del sitio ofrece la app con el botón «Descargar app». Para actualizarla:

1. Sube `version` en `app.json` y `package.json`.
2. `npm run build:web-apk` (perfil `web`: solo procesadores ARM y bibliotecas comprimidas, para que pese menos; el
   `versionCode` aumenta solo).
3. Descarga el APK que muestra EAS y, en la raíz del repositorio, ejecuta `npm run apk -- "C:/ruta/archivo.apk"`.
4. Publica el sitio (commit y push).

> **Dos firmas distintas.** El APK del sitio va firmado con la clave de EAS y las instalaciones de Google Play, con la de
> Google (Play App Signing). Android no permite actualizar una con la otra: para cambiar de una a otra hay que desinstalar
> primero. La app instalada desde el sitio **no se actualiza sola**: hay que descargar el APK nuevo, que se instala encima.
> Usa siempre el perfil `web` (misma clave); un APK firmado con otra clave no se podría instalar sobre el anterior.

### Verificación realizada (v1.0.0)

- `npm test` (240 pruebas), `npm run typecheck`, `npx eslint .`, `npm run doctor` (20/20): OK.
- `gradlew bundleRelease assembleRelease`: OK. Manifiesto final: `minSdk 24`, `targetSdk 36`, `compileSdk 37`;
  permisos solo normales (`INTERNET`, `ACCESS_NETWORK_STATE`, `WAKE_LOCK`, el de *install referrer* y uno interno de
  receptores no exportados), ningún permiso peligroso.
- APK de release instalado en emulador: portada con datos reales de Supabase, horarios, mapa (Google Maps en iframe),
  calendario, prédicas, células, formulario de oración y menú «Más» verificados visualmente (capturas en `store/screenshots/`).
- Prédicas en el emulador (versión de release, 2 de diciembre de 2026): video de YouTube reproducido dentro de la app,
  audio MP3 con avance de 15 s, y pausa comprobada al cambiar de pestaña y al salir con el botón Inicio
  (`dumpsys audio` sin reproductores activos en segundo plano). Manifiesto: solo permisos normales (se suma
  `MODIFY_AUDIO_SETTINGS`, de `expo-audio`) y ningún servicio en primer plano. Aviso de privacidad, términos y enlaces
  `lacosecha://terminos` verificados.

### Verificación realizada (v1.1.0, 10 de diciembre de 2026)

- `npm test` (284 pruebas), `npm run typecheck`, `npx expo lint`, `npm run doctor` (20/20) y, en la raíz,
  `npm run test:sql`, `astro check` (0 errores) y `astro build`: OK.
- `gradlew assembleRelease` con `expo-notifications`: OK. Manifiesto: `targetSdk 36`; se suma `POST_NOTIFICATIONS`
  (se pide solo al tocar «Activar notificaciones»), el receptor de Firebase Cloud Messaging y el canal por defecto
  `salmo-del-dia`; sigue sin permisos de ubicación, cámara, micrófono ni almacenamiento.
- Emulador (release, sin `google-services.json`): pantalla «Salmo del día», entrada en «Más» y versión 1.1.0; sin
  Firebase la app oculta las notificaciones, como se espera. La entrega real de una notificación se comprueba en un
  teléfono siguiendo `NOTIFICACIONES.md` (Parte E), porque necesita el proyecto de Firebase de la iglesia.

### Compilar en local (sin EAS)

```bash
npx expo prebuild --platform android      # genera android/ (no se versiona)
cd android && ./gradlew bundleRelease     # → app/build/outputs/bundle/release/app-release.aab
```

**Windows**: la compilación C++ de `react-native-worklets` supera el límite de 260 caracteres de ruta
(`ninja: error: mkdir(...): No such file or directory`). Activa las rutas largas de Windows
(`LongPathsEnabled`, requiere administrador) o compila desde una unidad corta:

```powershell
subst W: "C:\ruta\a\lacosecha\mobile"
cd W:\android; .\gradlew.bat bundleRelease
```

Si aun así falla (`ninja: error: mkdir(...)` dentro de `.cxx`), copia el proyecto a una carpeta corta real
(p. ej. `C:\lc`) y en `android/app/build.gradle` agrega dentro de `android { }`:
`externalNativeBuild { cmake { buildStagingDirectory = file("C:/x") } }`. Así se verificó la versión 1.0.0
(AAB y APK de release, probado en un emulador Android 17).

El proyecto generado firma con la clave de *debug*; para Play hay que configurar una clave de subida propia
(o usar EAS, que es lo recomendado).

## 6. Pruebas

`npm test` ejecuta 284 pruebas con **jest-expo** y **@testing-library/react-native**:

- `utils-test.ts` — formatos de fecha/hora, hora de Nicaragua (UTC-6), enlaces de WhatsApp/Maps, coordenadas, configuración.
- `media-test.tsx` — galería de eventos y anuncios: varias fotos, MP4 y YouTube embebido.
- `calendar-test.ts` — próxima reunión y enlaces de Google Calendar, cuadrícula mensual/semanal, próximos eventos, agrupación de prédicas.
- `facebook-test.ts` — análisis de enlaces de Facebook, resolución de «Compartir», listas blancas de los WebViews.
- `prayer-test.ts` — validación, cuerpo enviado a Supabase, antispam, límite local y errores del servidor.
- `content-test.tsx` — consultas PostgREST, mezcla de ajustes, enlaces de video resueltos por el sitio, caché sin conexión de `useContent`.
- `components-test.tsx` — horario semanal, calendario (mes/semana/día), formulario de oración, contacto, ministerios, células, galería, prédicas.
- `screens-test.tsx` — la app completa con Expo Router: cada pantalla se muestra y la navegación funciona.
- `youtube-test.ts` — enlaces de YouTube (watch, youtu.be, shorts, live, embed, tiempo de inicio), enlaces rechazados, lista blanca y HTML del reproductor, columnas nuevas de `sermons`.
- `security-test.ts` — secretos, HTTPS, permisos y manifiesto, enlaces externos, WebViews, límites del formulario, coherencia del aviso de privacidad y los términos.
- `psalms-test.tsx` — consulta de `daily_psalms`, salmos futuros ocultos, pantalla del salmo, salmos anteriores, `?id=`, compartir, Inicio y «Más».
- `notifications-test.tsx` — canal antes del permiso, permiso concedido/negado/bloqueado, registro y borrado del token, renovación al abrir la app, sin Firebase o fuera de Android, rutas aceptadas desde una notificación, apertura con la app cerrada y abierta, botón «Activar» e interruptor de Ajustes.
- `accessibility-test.tsx` — rol y nombre de cada control y descripción de cada imagen en las 14 pantallas; contraste de colores.

El SQL de la migración 008 se prueba aparte, desde la raíz del proyecto, con `npm run test:sql` (PostgreSQL embebido con
simulaciones de pg_net y pg_cron: registro de tokens, RLS, envío en lotes de 100, hora de envío, limpieza de tokens).

Los módulos nativos (video, audio, notificaciones, WebView, almacenamiento, márgenes seguros) se simulan en `jest.setup.ts`
y ninguna prueba sale a la red.

## 7. Mantenimiento

- **Tipos y datos de respaldo**: `src/lib/types.ts` y `src/lib/seed.ts` son copias de los del sitio.
  Si se agrega un campo en Supabase, actualizar ambos proyectos.
- **Textos legales**: se editan en `src/lib/legal.ts` del sitio y se copian a `mobile/src/lib/legal.ts`
  (una prueba falla si difieren). Actualiza `LEGAL_UPDATED`.
- **YouTube**: `src/lib/youtube.ts` es la misma lógica en el sitio y en la app.
- **Nuevo módulo del panel**: agregar su consulta en `lib/content.ts` (`loaders` y `fallbacks`), y la pantalla en `src/app/`.
- **Actualizar Expo**: `npx expo install expo@latest --fix`, luego `npm run doctor`, `npm test`.
