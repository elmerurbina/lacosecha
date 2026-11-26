# La Cosecha — App móvil (documentación técnica)

App Android (y compatible con iOS) de la **Comunidad Evangélica La Cosecha**, hecha con
**React Native + Expo SDK 58 + Expo Router**. Es la versión móvil de la parte pública del sitio
`comunidadlacosecha.com`: lee el mismo contenido de Supabase que se edita en el panel administrativo,
así que cualquier cambio en el panel aparece en la web y en la app sin publicar una nueva versión.

> La documentación de funcionalidades y el material para la ficha de Google Play están en
> [`FUNCIONALIDADES.md`](FUNCIONALIDADES.md).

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
npm run build:android   # AAB de producción en EAS (para Google Play)
npm run submit:android  # sube el último AAB a Google Play (pista interna, borrador)
```

> La app usa módulos nativos (expo-video, WebView), por eso no funciona en **Expo Go**:
> usa `npm run android` o un *development build* (`eas build --profile development`).

## 3. Arquitectura

```
mobile/
├── app.json                 Configuración de Expo (paquete, permisos, íconos, plugins, Supabase)
├── eas.json                 Perfiles de compilación/envío (development, preview, production)
├── assets/                  Ícono, ícono adaptativo (frente, fondo, monocromo) y splash
├── store/                   Ícono 512×512 y gráfico de funciones 1024×500 para Google Play
├── src/
│   ├── app/                 Rutas (Expo Router: cada archivo es una pantalla)
│   │   ├── _layout.tsx      Raíz: fuentes, splash, pila de navegación, estadísticas por pantalla
│   │   ├── (tabs)/          Pestañas: Inicio, Horarios, Eventos, Prédicas, Más
│   │   ├── quienes-somos.tsx, ministerios.tsx, celulas.tsx, contacto.tsx, oracion.tsx
│   │   ├── privacidad.tsx   Aviso de privacidad dentro de la app (requisito de Play)
│   │   └── ajustes.tsx      Estadísticas on/off, borrar caché, versión
│   ├── components/          UI (tarjetas, calendario, reproductor, mapa, formulario…)
│   ├── hooks/useContent.ts  Datos con caché sin conexión (stale-while-revalidate)
│   └── lib/                 Lógica sin interfaz (probada con Jest)
│       ├── config.ts        URL/clave pública de Supabase y dominio del sitio (desde app.json → extra)
│       ├── content.ts       Consultas PostgREST (equivalente a src/lib/content.ts de la web)
│       ├── seed.ts          Datos de respaldo (copia de src/data/seed.ts de la web)
│       ├── calendar.ts      Semana actual, cuadrícula mensual, enlaces de Google Calendar
│       ├── facebook.ts      Enlaces de Facebook → reproductor embebido
│       ├── prayer.ts        Validación y envío de peticiones de oración
│       ├── analytics.ts     Estadísticas anónimas (misma tabla `interactions` que la web)
│       ├── links.ts         Apertura segura de enlaces externos
│       ├── storage.ts       AsyncStorage sin excepciones
│       └── theme.ts, utils.ts, types.ts, sermons.ts
└── __tests__/               96 pruebas (lógica, caché, componentes, navegación)
```

### Correspondencia web → app

| Web (Astro) | App |
|---|---|
| `/` (index.astro) | Pestaña **Inicio** |
| `/horarios` (WeekCalendar + mapa) | Pestaña **Horarios** (`WeekSchedule`, `MapEmbed`) |
| `/eventos` (Calendar, anuncios, galería) | Pestaña **Eventos** (`EventCalendar`, `AnnouncementList`, `Gallery`) |
| `/predicas` (SermonCard) | Pestaña **Prédicas** (`SermonCard`: MP4 nativo / Facebook) |
| `/quienes-somos`, `/ministerios`, `/celulas`, `/contacto` | Pantallas del menú **Más** |
| `PrayerForm.astro` (`/contacto#oracion`) | Pantalla **Petición de oración** |
| `/privacidad` | Pantalla **Aviso de privacidad** |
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
  - reproductor de Facebook: solo `facebook.com`, `fbcdn.net`, `facebook.net`.
- `openLink` solo abre esquemas `https:`, `tel:`, `mailto:`, `geo:`, `whatsapp:`.
- `allowBackup=false`: el identificador anónimo y la caché no viajan a copias de seguridad.
- Sin cuentas, sin tokens de usuario, sin datos sensibles guardados en el dispositivo.

## 4. Cumplimiento de Google Play (checklist técnico)

| Requisito | Cómo se cumple |
|---|---|
| **Nivel de API objetivo** | `targetSdkVersion 36` (Android 16), `compileSdk 37`, `minSdk 24` (por defecto en Expo SDK 58 / RN 0.88). |
| **Formato AAB** | Perfil `production` de EAS → `app-bundle`. |
| **Firma** | EAS genera y guarda la clave de subida; activar **Play App Signing** en Play Console. |
| **versionCode** | `appVersionSource: remote` + `autoIncrement` en EAS: cada build de producción sube el número. |
| **Permisos mínimos** | Solo `INTERNET`. Se bloquean explícitamente (`blockedPermissions`) ubicación, cámara, micrófono, almacenamiento, medios, `SYSTEM_ALERT_WINDOW`, `VIBRATE`, servicios en primer plano y `AD_ID`. No hay permisos peligrosos, así que no hace falta pantalla de solicitud de permisos. |
| **Servicios en primer plano** | `expo-video` con `supportsBackgroundPlayback: false` → no se declara `FOREGROUND_SERVICE_MEDIA_PLAYBACK` (evita el formulario de declaración). |
| **ID de publicidad** | No se usa; `AD_ID` bloqueado. En Play Console responder «No» a «¿Usa el ID de publicidad?». |
| **Edge-to-edge (Android 15+)** | RN 0.88 dibuja de borde a borde; las pantallas usan `react-native-safe-area-context`, la barra de pestañas y los encabezados aplican los márgenes. |
| **Gesto «atrás» predictivo** | `predictiveBackGestureEnabled: true` (`enableOnBackInvokedCallback`). |
| **Política de privacidad** | En la app (Más → Aviso de privacidad) y en `https://comunidadlacosecha.com/privacidad` (actualizada para cubrir la app). |
| **Eliminación de datos** | No hay cuentas. Ajustes ofrece desactivar estadísticas (borra el ID), borrar caché y un correo para solicitar eliminación de peticiones. |
| **Accesibilidad** | Áreas táctiles ≥ 48 dp, `accessibilityRole/Label/State` en controles, regiones `live` en errores y estados, íconos decorativos ocultos a TalkBack, textos con contraste alto sobre fondo oscuro. |
| **Tamaño** | `enableMinifyInReleaseBuilds` (R8) y `enableShrinkResourcesInReleaseBuilds`. |
| **Contenido generado por usuarios** | Las peticiones de oración **no se publican**; solo las lee el equipo pastoral. No aplica la política de UGC. |

## 5. Publicar en Google Play (paso a paso)

1. **Cuenta de desarrollador** en Google Play Console (cuota única). Si es cuenta personal nueva,
   Google exige una **prueba cerrada con al menos 12 testers durante 14 días** antes de producción;
   una cuenta de organización (la iglesia) no tiene ese requisito.
2. **EAS**: `npm i -g eas-cli`, `eas login`, y en `mobile/`: `eas init` (agrega `extra.eas.projectId` a `app.json`).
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

### Verificación realizada (v1.0.0)

- `npm test` (96 pruebas), `npm run typecheck`, `npx eslint .`, `npm run doctor` (20/20): OK.
- `gradlew bundleRelease assembleRelease`: OK. Manifiesto final: `minSdk 24`, `targetSdk 36`, `compileSdk 37`;
  permisos solo normales (`INTERNET`, `ACCESS_NETWORK_STATE`, `WAKE_LOCK`, el de *install referrer* y uno interno de
  receptores no exportados), ningún permiso peligroso.
- APK de release instalado en emulador: portada con datos reales de Supabase, horarios, mapa (Google Maps en iframe),
  calendario, prédicas, células, formulario de oración y menú «Más» verificados visualmente (capturas en `store/screenshots/`).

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

`npm test` ejecuta 96 pruebas con **jest-expo** y **@testing-library/react-native**:

- `utils-test.ts` — formatos de fecha/hora, hora de Nicaragua (UTC-6), enlaces de WhatsApp/Maps, coordenadas, configuración.
- `calendar-test.ts` — próxima reunión y enlaces de Google Calendar, cuadrícula mensual/semanal, próximos eventos, agrupación de prédicas.
- `facebook-test.ts` — análisis de enlaces de Facebook, resolución de «Compartir», listas blancas de los WebViews.
- `prayer-test.ts` — validación, cuerpo enviado a Supabase, antispam, límite local y errores del servidor.
- `content-test.tsx` — consultas PostgREST, mezcla de ajustes, enlaces de video resueltos por el sitio, caché sin conexión de `useContent`.
- `components-test.tsx` — horario semanal, calendario (mes/semana/día), formulario de oración, contacto, ministerios, células, galería, prédicas.
- `screens-test.tsx` — la app completa con Expo Router: cada pantalla se muestra y la navegación funciona.

Los módulos nativos (video, WebView, almacenamiento, márgenes seguros) se simulan en `jest.setup.ts`
y ninguna prueba sale a la red.

## 7. Mantenimiento

- **Tipos y datos de respaldo**: `src/lib/types.ts` y `src/lib/seed.ts` son copias de los del sitio.
  Si se agrega un campo en Supabase, actualizar ambos proyectos.
- **Nuevo módulo del panel**: agregar su consulta en `lib/content.ts` (`loaders` y `fallbacks`), y la pantalla en `src/app/`.
- **Actualizar Expo**: `npx expo install expo@latest --fix`, luego `npm run doctor`, `npm test`.
