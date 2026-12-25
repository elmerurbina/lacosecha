# Comunidad Evangélica La Cosecha — Sitio web y panel administrativo

Sitio público y panel administrativo en [Astro](https://astro.build) + [Supabase](https://supabase.com),
desplegado en Vercel. Juigalpa, Chontales, Nicaragua.

- Sitio público: `https://comunidadlacosecha.com`
- Panel: `https://admin.comunidadlacosecha.com` (en local: `http://localhost:4321/admin`)

- App móvil (Android/iOS, React Native + Expo): carpeta [`mobile/`](mobile/README.md) —
  documentación técnica en `mobile/README.md` y funcional/Google Play en `mobile/FUNCIONALIDADES.md`.

## Desarrollo

```bash
npm install
astro dev --background   # http://localhost:4321
npm run build
npx astro check          # verificación de tipos
```

Sin variables de entorno el sitio usa los datos de `src/data/seed.ts` y el panel muestra «Panel no configurado».

## Puesta en marcha de Supabase

1. Copia `.env.example` a `.env` y completa `SUPABASE_URL` y `SUPABASE_ANON_KEY`
   (las mismas variables van en Vercel → Settings → Environment Variables).
2. En el SQL Editor de Supabase ejecuta, en orden:
   - `supabase/001_schema.sql` — tablas, RLS, peticiones de oración y purga a los 3 meses
   - `supabase/002_admin_panel.sql` — ajustes del sitio, células, métricas, bucket `media`
   - `supabase/003_seed.sql` — datos iniciales (horarios, ministerios, células, textos)
   - `supabase/004_cells_and_location.sql` — foto, título, descripción y horario de las células
   - `supabase/005_ministry_media.sql` — varias fotos y videos por ministerio, con portada elegible
   - `supabase/006_sermon_audio_youtube.sql` — prédicas en audio MP3 y enlaces de YouTube
   - `supabase/007_contact_update.sql` — teléfono/WhatsApp y correo de contacto actuales (con el nombre de quien atiende)
   - `supabase/008_daily_psalms_push.sql` — Salmo del día y notificaciones push de la app (requiere **pg_net**; ver `mobile/NOTIFICACIONES.md`). Prueba local: `npm run test:sql`
   - `supabase/009_contact_email.sql` — correo de contacto actual (reemplaza el del 007)
   - `supabase/010_psalm_reschedule.sql` — reprogramar un salmo ya enviado lo vuelve a enviar; revisión cada minuto
   - `supabase/011_event_announcement_media.sql` — varias imágenes en eventos y anuncios; videos MP4 y de YouTube en eventos. **Ejecutar antes de publicar el panel**
   Requiere las extensiones **pg_cron** y **pg_net** (Database → Extensions).
3. Crea las cuentas de administración en Authentication → Users → *Add user*
   (no hay registro público) y autorízalas:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'correo@ejemplo.com';
   ```
4. En Authentication → URL Configuration agrega `https://admin.comunidadlacosecha.com` como Site URL / Redirect URL.

## Estructura

- `src/pages/` — páginas públicas (renderizadas bajo demanda con ISR de 60 s) y `admin/` (SPA estática).
- `src/admin/` — panel: `main.ts` (sesión y rutas `#/…`), `resources.ts` (definición de cada módulo),
  `views/` (inicio, métricas, contenido, CRUD genérico, peticiones), `upload.ts` (Storage + WebP), `charts.ts`.
- `src/lib/content.ts` — lectura del contenido publicado desde Supabase (con respaldo local).
- `src/lib/supabase-client.ts` — formulario de oración y métricas anónimas del sitio público.
- `vercel.json` — subdominio `admin.` → `/admin`, y `noindex` para el panel.

Para agregar un nuevo módulo administrable basta con crear su tabla (con RLS) y añadir un objeto en `src/admin/resources.ts`.

## App para Android en la portada

El botón «Descargar app» entrega `public/descargas/la-cosecha.apk`; versión, tamaño y huella salen de
`src/data/app-release.json`. Para poner una versión nueva: `npm run build:web-apk` en `mobile/`, descargar el APK de EAS y
`npm run apk -- "C:/ruta/archivo.apk"` aquí. Detalles en `mobile/README.md` → «APK del sitio web».

## Seguridad

Toda la autorización la imponen Supabase Auth y las políticas RLS: los visitantes solo pueden leer contenido publicado
e insertar peticiones/métricas; solo los usuarios en `public.admins` pueden leer peticiones, ver métricas y modificar
contenido o archivos. Nunca uses la `service_role` key en este proyecto.
