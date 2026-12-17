# Salmo del día y notificaciones push — guía paso a paso

Esta guía deja funcionando el **Salmo del día** con notificaciones en Android y publica la versión **1.1.0** en
Google Play. Sigue las partes en orden; cada una dice cómo comprobar que quedó bien.

| Parte | Dónde | Tiempo aprox. |
|---|---|---|
| A. Base de datos | Supabase | 5 min |
| B. Proyecto de Firebase | console.firebase.google.com | 10 min |
| C. Credenciales en EAS | expo.dev / terminal | 5 min |
| D. Publicar el sitio (panel) | Vercel | 5 min |
| E. Probar en un teléfono | Teléfono Android + panel | 20 min |
| F. Nuevo `.aab` y publicación en producción | Terminal + Play Console | 30 min + revisión de Google |

---

## Cómo funciona (resumen)

```
Panel (admin.comunidadlacosecha.com)  ──guarda──▶  Supabase: tabla daily_psalms
                                                       │
App (al activar notificaciones) ──token──▶ register_push_device() → tabla push_devices
                                                       │
pg_cron cada minuto → send_due_psalms() ──pg_net──▶ Servicio push de Expo ──▶ Firebase Cloud Messaging ──▶ teléfonos
```

- El panel guarda el **salmo** (cita, texto, reflexión), la **fecha** y la **hora de envío** (hora de Nicaragua).
- La app **no pide permiso al abrirse**: la persona toca «Activar notificaciones» (en Inicio, en la pantalla del salmo
  o en Ajustes). Solo entonces Android pide el permiso y la app registra el token de Expo del teléfono.
- Cada minuto la base de datos revisa si hay un salmo publicado **para hoy** cuya hora ya llegó y que aún no se
  envió; si lo hay, lo envía una vez. El botón de campana del panel lo envía en el momento.
- Al tocar la notificación se abre la pantalla **Salmo del día** con ese salmo. Los salmos con fecha futura no se ven en
  la app hasta su día.
- Si alguien desinstala la app, Expo responde `DeviceNotRegistered` y su token se borra solo. Los tokens de teléfonos
  que no abren la app en 6 meses también se borran.
- No hay ninguna clave secreta en la app ni en el sitio: el envío sale desde la base de datos.

---

## Parte A — Base de datos (Supabase)

1. Entra a **supabase.com → tu proyecto → SQL Editor → New query**.
2. Si aún no lo hiciste, ejecuta antes `supabase/006_sermon_audio_youtube.sql` y `supabase/007_contact_update.sql`.
   Después del 008 ejecuta también `supabase/010_psalm_reschedule.sql` (reprogramar un salmo ya enviado y envío cada minuto).
   Después de esos, ejecuta siempre `supabase/009_contact_email.sql` (correo de contacto actual; el 007 pone el anterior).
3. Copia todo el contenido de **`supabase/008_daily_psalms_push.sql`**, pégalo y pulsa **Run**.
   Se puede ejecutar varias veces sin problema.
4. Comprueba que quedó bien ejecutando:

   ```sql
   select jobname, schedule from cron.job where jobname = 'salmo-del-dia';   -- debe salir * * * * *
   select count(*) from public.daily_psalms;                                 -- 0 (aún no hay salmos)
   ```

   Si aparece *extension "pg_net" is not available*: **Database → Extensions**, busca **pg_net** y actívala; haz lo
   mismo con **pg_cron**; luego vuelve a ejecutar el archivo.

> Prueba automática del SQL (opcional, en tu computadora): en la carpeta del proyecto `npm run test:sql`.
> Usa una base de datos de prueba en memoria; no toca la de Supabase.

---

## Parte B — Proyecto de Firebase

Firebase Cloud Messaging (FCM) es el servicio de Google que entrega las notificaciones en Android. Es gratis.

1. Entra a **https://console.firebase.google.com** con la cuenta de Google de la iglesia.
2. **Crear un proyecto** → nombre `La Cosecha` → Continuar.
   - Google Analytics: **desactívalo** (la app no lo usa y así no hay que declararlo en Google Play) → **Crear proyecto**.
3. En la página del proyecto, toca el ícono de **Android** («Agregar app»):
   - **Nombre del paquete de Android**: `com.comunidadlacosecha.app` (exactamente así).
   - Sobrenombre: `La Cosecha Android`. El campo SHA-1 se deja vacío.
   - **Registrar app**.
4. **Descargar `google-services.json`** y guárdalo en la carpeta **`mobile/`** del proyecto
   (queda `mobile/google-services.json`). Los pasos siguientes del asistente («Agregar el SDK de Firebase»)
   **no se hacen**: Expo ya los hace. Pulsa *Siguiente* hasta terminar.
5. **Clave privada para enviar (FCM V1)**:
   - Ícono de engranaje ⚙ → **Configuración del proyecto** → pestaña **Cuentas de servicio**.
   - **Generar nueva clave privada** → **Generar clave**. Se descarga un archivo como
     `la-cosecha-xxxxx-firebase-adminsdk-xxxxx.json`.
   - ⚠️ Esta clave **es secreta**. No la subas a GitHub (ya está en `.gitignore`), no la envíes por WhatsApp ni por correo.
     Solo se sube a EAS en la Parte C. Después puedes guardarla en un lugar seguro y borrarla de la computadora.
6. Comprueba: en **Configuración del proyecto → Cloud Messaging** debe decir
   **«API de Firebase Cloud Messaging (V1): Habilitada»**. Si dice «Inhabilitada», toca los tres puntos → *Administrar
   API en Google Cloud Console* → **Habilitar**.

### ¿Se puede subir `google-services.json` a GitHub?

Sí. Expo y Google indican que contiene solo identificadores públicos del proyecto. **Debe subirse al repositorio**
(EAS compila lo que está en git). Lo que **nunca** se sube es la clave privada del paso 5.

---

## Parte C — Credenciales en EAS (Expo)

1. Abre una terminal en la carpeta `mobile/` e inicia sesión (si no lo hiciste antes):

   ```powershell
   npx eas-cli@latest login
   ```

2. Sube la **clave privada FCM V1** a EAS:

   ```powershell
   npx eas-cli@latest credentials
   ```

   Elige, en este orden: **Android** → **production** → **Google Service Account** →
   **Manage your Google Service Account Key for Push Notifications (FCM V1)** →
   **Set up a Google Service Account Key for Push Notifications (FCM V1)** → **Upload a new service account key**
   → escribe la ruta del archivo `...firebase-adminsdk...json` del paso B5.

   *Alternativa sin terminal*: **expo.dev → proyecto la-cosecha → Project settings → Credentials → Android →
   com.comunidadlacosecha.app → Service credentials → FCM V1 service account key → Add a service account key →
   Upload new key → Save.*

3. Sube `google-services.json` al repositorio:

   ```powershell
   git add google-services.json
   ```

   ```powershell
   git commit -m "Firebase para notificaciones"
   ```

4. Comprueba que la app lo detecta:

   ```powershell
   npx expo config --type public
   ```

   En el resultado debe aparecer `googleServicesFile: './google-services.json'` y `pushEnabled: true`.
   Si no está el archivo, la app compila igual pero **oculta** las notificaciones (`pushEnabled: false`).

---

## Parte D — Publicar el sitio (panel administrativo)

El panel ya trae la sección **Salmo del día**. Publica el sitio como siempre (subir los cambios a GitHub → Vercel lo
despliega). Después entra a **admin.comunidadlacosecha.com**: en el menú lateral, dentro de *Contenido*, aparece
**Salmo del día**.

### Uso diario del panel

1. **Salmo del día → Nuevo salmo**.
2. Completa:
   - **Salmo (cita)**: `Salmo 23:1-3` (es el título en la app y el inicio de la notificación).
   - **Fecha**: el día en que se mostrará. Solo puede haber un salmo por día.
   - **Hora de la notificación**: hora de Nicaragua (por defecto 6:00 AM). Llega en uno o dos minutos. Revisa si es a. m. o p. m.
   - **Texto del salmo** y **Reflexión**.
   - **Enviar notificación…** (marcado) y **Publicado** (marcado).
3. **Guardar**. Puedes dejar programados los salmos de toda la semana o del mes.
4. En el listado, la columna **Notificación** dice *Programada*, *Enviada (fecha · N teléfonos)*, *Sin notificación*
   o *No enviada* (si la fecha ya pasó y no se envió).
5. El botón de **campana** 🔔 de cada fila envía la notificación **en ese momento** a todos los teléfonos (pide
   confirmación y dice a cuántos teléfonos llegará). Úsalo con cuidado para no enviar dos veces.

> Si guardas un salmo para **hoy** con una hora que ya pasó, se envía en uno o dos minutos.
> Si editas un salmo que ya se envió, la notificación no se repite, salvo que cambies la fecha o pongas una hora que aún no llega (usa la campana si de verdad quieres reenviarlo).

---

## Parte E — Probar en un teléfono antes de publicar

1. En `mobile/`, compila un APK de prueba (se instala directo, sin Play Store):

   ```powershell
   npm run build:preview
   ```

   Al terminar, EAS muestra un enlace/QR: ábrelo en un teléfono Android e instala el APK.
2. Abre la app → **Más → Salmo del día → Activar notificaciones** → **Permitir**.
3. En Supabase (SQL Editor) comprueba que el teléfono quedó registrado:

   ```sql
   select platform, created_at, last_seen_at from public.push_devices;
   ```

4. En el panel crea un salmo con la **fecha de hoy** y una **hora que ya pasó** (o pulsa la campana).
5. En uno o dos minutos llega la notificación **«Salmo del día»**. Tócala: se abre la pantalla del salmo.
6. Prueba también: Ajustes → apagar **Salmo del día** (la fila desaparece de `push_devices`) y volver a encenderlo.
7. Si no llega, revisa la respuesta de Expo:

   ```sql
   select created, status_code, content from net._http_response order by created desc limit 5;
   ```

   | Lo que ves | Qué significa / qué hacer |
   |---|---|
   | `"status":"ok"` | Expo lo aceptó. Si no llega: revisa que las notificaciones de la app estén permitidas en Android y que el teléfono tenga internet. |
   | `InvalidCredentials` | Falta la clave FCM V1 en EAS o es de otro proyecto (Parte C2). |
   | `DeviceNotRegistered` | Ese teléfono desinstaló la app; el token se borra solo. |
   | `MismatchSenderId` | El `google-services.json` no es del mismo proyecto de Firebase que la clave FCM V1. |
   | Tabla vacía | No había salmo para hoy, ya se había enviado, o no hay teléfonos registrados. |

> Las notificaciones **no** funcionan en Expo Go ni en el emulador sin Google Play: usa el APK de `build:preview`.

---

## Parte F — Crear el nuevo `.aab` y publicarlo en producción

La versión ya está en **1.1.0** (`app.json`). EAS sube solo el *versionCode* (la versión 2 ya se usó; esta será la 3).

### 1. Compilar el `.aab`

En `mobile/`:

```powershell
npm run build:android
```

- Tarda ~15–20 minutos en los servidores de Expo.
- Al terminar: **expo.dev → la-cosecha → Builds →** el build *production* → **Download** → archivo `.aab`.

### 2. Actualizar «Seguridad de los datos» (obligatorio antes de enviar)

Play Console → **Política → Contenido de la app → Seguridad de los datos → Administrar**:

- **Identificadores del dispositivo u otros → ID del dispositivo u otro**: ya estaba marcado (estadísticas).
  Agrega la finalidad **Funcionalidad de la app** (el token de notificaciones). Recopilado: Sí · Compartido: No ·
  Opcional: Sí · Se procesa de forma efímera: No.
- Lo demás no cambia. Guarda. (El detalle está en `FUNCIONALIDADES.md`, sección 6.)

Publica también el sitio con el **aviso de privacidad actualizado** (Parte D): ya menciona las notificaciones, Expo y
Firebase Cloud Messaging.

### 3. Subir la versión

**Mientras sigues en la prueba cerrada (antes de los 14 días):**

1. Play Console → **Pruebas → Prueba cerrada (Alpha) → Crear versión**.
2. **Subir** el `.aab` nuevo (o *Agregar desde la biblioteca* si lo subiste antes).
3. Notas de la versión (es-419):

   ```
   Nuevo: Salmo del día. Lee cada día un salmo con su reflexión y, si quieres, recibe una notificación cuando se publique. Puedes activarla o desactivarla en Ajustes.
   ```

4. **Siguiente → Guardar → Enviar a revisión** (en *Descripción general de la publicación*). Los testers recibirán la
   actualización desde Play Store. Esto **no** reinicia los 14 días.

**Cuando Google apruebe el acceso a producción:**

1. Play Console → **Producción → Crear versión**.
2. **Agregar desde la biblioteca** → elige **3 (1.1.0)** (no hace falta volver a compilar).
3. Pega las mismas notas de la versión → **Siguiente**.
4. Revisa los avisos (los amarillos son recomendaciones; los rojos hay que resolverlos) → **Guardar**.
5. **Descripción general de la publicación → Enviar cambios a revisión**.
6. Tras la aprobación (horas a pocos días) la app queda publicada. Puedes elegir lanzamiento por etapas (p. ej. 20 %)
   o completo (100 %).

### 4. Versiones futuras

- Los salmos, horarios, prédicas, etc. **no** requieren nueva versión: se cargan desde el panel.
- Si cambias el código de la app: sube `version` en `app.json` (p. ej. `1.1.1`) → `npm run build:android` → sube el
  `.aab` a producción como en el punto 3.

---

## Lista de verificación

- [ ] A: `008_daily_psalms_push.sql` ejecutado y tarea `salmo-del-dia` creada.
- [ ] B: proyecto de Firebase con la app `com.comunidadlacosecha.app`, `mobile/google-services.json` descargado.
- [ ] B/C: clave FCM V1 subida a EAS (y no a GitHub).
- [ ] C: `google-services.json` en git; `npx expo config --type public` muestra `pushEnabled: true`.
- [ ] D: sitio publicado; «Salmo del día» visible en el panel; aviso de privacidad nuevo en /privacidad.
- [ ] E: notificación recibida en un teléfono real y abre el salmo.
- [ ] F: Seguridad de los datos actualizada; `.aab` 1.1.0 subido y enviado a revisión.

## Archivos de esta función

| Archivo | Qué hace |
|---|---|
| `supabase/008_daily_psalms_push.sql` | Tablas, permisos (RLS), registro de tokens, envío por lotes y tarea cada minuto. |
| `supabase/tests/008_daily_psalms_push.test.mjs` | Prueba del SQL (`npm run test:sql`). |
| `src/admin/resources.ts`, `src/admin/psalms.ts` | Sección «Salmo del día» del panel y botón de envío. |
| `mobile/src/lib/notifications.ts` | Permiso, canal de Android, token y registro en Supabase. |
| `mobile/src/hooks/usePush.ts`, `mobile/src/components/PushOptIn.tsx` | Botón «Activar notificaciones» e interruptor de Ajustes. |
| `mobile/src/app/salmo.tsx` | Pantalla del salmo con reflexión, compartir y salmos anteriores. |
| `mobile/src/app/_layout.tsx` | Abre el salmo al tocar la notificación. |
| `mobile/app.config.ts` | Agrega `google-services.json` a la compilación y `pushEnabled`. |
| `mobile/assets/notification-icon.png` | Ícono de la notificación (96×96, blanco sobre transparente). |
| `mobile/__tests__/notifications-test.tsx`, `psalms-test.tsx` | Pruebas automáticas de la función. |
