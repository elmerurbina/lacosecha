# La Cosecha — Funcionalidades y ficha de Google Play

Documento funcional de la app móvil de la **Comunidad Evangélica La Cosecha** (Juigalpa, Chontales, Nicaragua)
y respuestas listas para copiar en **Google Play Console**.

> Documentación técnica: [`README.md`](README.md).

---

## 1. ¿Qué es la app?

Es la app oficial de la iglesia. Reúne en el teléfono todo lo que ofrece el sitio web
`comunidadlacosecha.com`: horarios de culto, ubicación, calendario de eventos, anuncios, fotografías,
prédicas en video y audio, ministerios, células (grupos en hogares), medios de contacto y el envío de peticiones
de oración. El contenido lo actualiza el equipo de la iglesia desde su panel administrativo y aparece
en la app automáticamente.

- **Gratis**, sin anuncios, sin compras dentro de la app.
- **Sin registro**: no hay cuentas ni contraseñas.
- **Funciona sin conexión** con la última información descargada.
- **Sin permisos especiales**: no pide ubicación, cámara, micrófono, contactos ni archivos.
- Idioma: español.

## 2. Funcionalidades

### Navegación

Barra inferior con cinco pestañas: **Inicio**, **Horarios**, **Eventos**, **Prédicas** y **Más**.
En «Más» están Salmo del día, Quiénes somos, Ministerios, Células, Contacto, Petición de oración, Aviso de privacidad,
Términos y condiciones y Ajustes.
En todas las pantallas se puede **deslizar hacia abajo para actualizar** el contenido.

### Inicio
- Portada con el nombre, lema («Jehová peleará por nosotros…» — Éxodo 14:14) y botones «Horarios» y «Cómo llegar».
- **Accesos rápidos**: Horarios, Ministerios, Eventos, Prédicas, Oración y Ubicación.
- **Salmo del día**: la cita y el inicio del salmo de hoy; al tocarlo se abre completo con su reflexión.
- Invitación a **activar las notificaciones** del salmo (solo si aún no están activadas).
- Bienvenida con la descripción de la iglesia y sus pastores.
- **Horario de la semana** con el día de hoy resaltado (ver Horarios).
- **Próximos eventos** (los 3 siguientes); si no hay, enlaces a Facebook, Instagram y TikTok.
- Tres ministerios destacados, los anuncios más recientes y la galería de fotos.
- Invitación a enviar una **petición de oración** o escribir por **WhatsApp**.

### Salmo del día
- El salmo de hoy (cita, texto y **reflexión**) que publica la iglesia desde el panel, con botón **Compartir**.
- **Salmos anteriores** (hasta 30): al tocar uno se muestra arriba. Los salmos programados para días futuros no se ven antes de su fecha.
- **Notificación diaria** opcional: la app nunca pide permiso al abrirse; la persona toca «Activar notificaciones»
  y Android pide el permiso. La notificación llega a la hora que elige la iglesia y al tocarla abre ese salmo.
  Configuración y pruebas: `NOTIFICACIONES.md`.

### Horarios y ubicación
- Agenda de la **semana actual** (domingo a sábado, hora de Nicaragua) con cada culto y reunión en su color.
- Nota de **oración y ayuno** (lunes a viernes).
- Al tocar una reunión se abre una ficha con día, hora, descripción, dirección y el botón
  **«Agregar a Google Calendar»** (se agrega como evento semanal).
- **Mapa** de la ubicación del templo y botones **Cómo llegar** (navegación en Google Maps),
  **Ver en Google Maps** y **Pedir indicaciones** por WhatsApp.

### Eventos y noticias
- **Calendario interactivo** con vistas **Mes**, **Semana** y **Día**, botones anterior/siguiente y «Hoy».
- Interruptor para **mostrar u ocultar los cultos semanales** dentro del calendario.
- Al tocar un día se ven sus actividades; los eventos especiales tienen **«Agregar a Google Calendar»**.
- Mensaje claro cuando un período no tiene eventos.
- **Comunicados** (anuncios), con los destacados primero y una o varias imágenes.
- Los eventos pueden tener varias fotos, videos MP4 y videos de YouTube, que se ven dentro de la app.
- **Galería** de fotografías con «Ver más» y **visor a pantalla completa** (deslizar entre fotos).

### Prédicas
- Las 4 prédicas más recientes y el **catálogo completo** desplegable, agrupado por **mes y año**.
- Videos propios (MP4) con el **reproductor nativo** (pantalla completa); solo se descargan al tocar «reproducir».
- Videos de **YouTube** con el reproductor oficial de YouTube **dentro de la app** (miniatura del video como portada;
  sirven enlaces normales, youtu.be, Shorts y transmisiones en vivo, incluso con minuto de inicio).
- Videos de **Facebook** con su reproductor dentro de la app; los enlaces «Compartir» se convierten con ayuda del sitio web y, si no se puede, el video se abre en la app de Facebook.
- **Audio MP3** con reproductor propio: reproducir/pausar, barra de progreso (tocar para saltar), retroceder y
  adelantar 15 segundos y duración. Si la prédica también tiene video, se puede elegir **solo escuchar** (ahorra datos).
  Solo suena un audio a la vez.
- Los videos y audios **se pausan al cambiar de pestaña o salir de la app** (no hay reproducción en segundo plano).
- Fecha, predicador y descripción de cada mensaje (las largas, con «Ver más»); enlace a la página de Facebook de la iglesia.

### Quiénes somos
Historia (fundada el 20 de diciembre de 2025), misión, visión, valores y liderazgo
(Pastor Pedro Obando y Pastora Fátima González), con el versículo lema.

### Ministerios
Tarjeta por ministerio (Generación de Fuego, Escuela de Líderes, Discipulado, Programa Esperanza,
Evangelismo, Alabanza, Intercesión, Multimedia…) con portada en foto o video y botón **«Ver más»**
que despliega la descripción, actividades, **galería de fotos y videos** y líderes.

### Células (grupos de crecimiento)
Cada célula con foto, anfitrión, día y hora de reunión, descripción, **mapa** y botones
**Ver ubicación** / **Cómo llegar**. Botón **«Quiero unirme»** por WhatsApp.

### Contacto
WhatsApp y teléfono (+505 5789 3565, Mackferson Sequeira), correo (mackferson203@gmail.com, Mackferson Sequeira), ubicación (cómo llegar), Facebook, Instagram y TikTok:
cada uno abre directamente la aplicación correspondiente.

### Petición de oración
- Campos: nombre (opcional), teléfono o correo (opcional), petición (obligatoria, 10 a 1500 caracteres, con contador).
- Opción **«Mantener mi petición confidencial»** (activada por defecto).
- **Consentimiento explícito** obligatorio, con enlaces al aviso de privacidad y a los términos.
- Mensajes claros de éxito o error, y alternativa por WhatsApp si no hay conexión.
- Protección contra abuso: máximo 3 envíos por hora desde el teléfono, además del límite del servidor.
- Las peticiones **solo las lee el equipo pastoral**; nunca se publican. Se **eliminan a los 3 meses**.

### Aviso de privacidad y términos y condiciones
Textos completos dentro de la app, idénticos a los del sitio (`https://comunidadlacosecha.com/privacidad` y
`https://comunidadlacosecha.com/terminos`).

- **Aviso de privacidad** (12 apartados): responsable, datos que se recopilan (peticiones, estadísticas anónimas,
  datos técnicos, datos guardados en el teléfono), lo que **no** se recopila, finalidades, proveedores (Supabase, Vercel)
  y transferencia internacional, contenido de terceros (Google Maps, YouTube, Facebook) con enlaces a sus políticas,
  plazos de conservación (peticiones 3 meses, estadísticas 2 años), seguridad, derechos según la Ley N.º 787 y cómo
  ejercerlos, menores de edad y cambios.
- **Términos y condiciones**: aceptación, el servicio, uso permitido, peticiones de oración (incluye que **no es un
  servicio de emergencias** y los números 118, 115 y 128), propiedad intelectual, servicios de terceros (con enlaces a los
  términos de YouTube, Google Maps y Meta), disponibilidad y responsabilidad, privacidad, cambios y ley aplicable.

### Ajustes y acerca de
- Activar/desactivar las **notificaciones del salmo del día** (al desactivarlas se borra del servidor el token del teléfono; si Android las bloqueó, lo explica y ofrece abrir los ajustes).
- Activar/desactivar las **estadísticas anónimas de uso** (al desactivarlas se borra el identificador aleatorio).
- Accesos al aviso de privacidad y a los términos.
- **Solicitar la eliminación de datos** por correo.
- **Borrar datos guardados** (copia sin conexión e imágenes).
- Versión de la app y enlace al sitio web.

### Accesibilidad
Compatible con **TalkBack** (botones y controles con nombre y función, verificado por pruebas automáticas en las 13
pantallas), áreas táctiles de al menos 48 dp, contraste WCAG AA (≥ 4.5:1) en todos los colores de texto, barra del
audio ajustable con TalkBack (±15 s), respeta el tamaño de letra del sistema y el gesto «atrás» predictivo.

---

## 3. Ficha de Play Store (textos para copiar)

**Nombre de la app** (máx. 30): `Comunidad La Cosecha`

**Descripción breve** (máx. 80):
```
Horarios, eventos, prédicas y peticiones de oración de la iglesia La Cosecha.
```

**Descripción completa** (máx. 4000):
```
La app oficial de la Comunidad Evangélica La Cosecha, iglesia de las Asambleas de Dios en Juigalpa, Chontales, Nicaragua.

Ten a mano todo lo de tu iglesia:

• HORARIOS: los cultos y reuniones de la semana, con el día de hoy resaltado. Agrega cualquier reunión a tu Google Calendar con un toque.
• CÓMO LLEGAR: mapa del templo y navegación directa con Google Maps.
• EVENTOS: calendario por mes, semana o día, con los cultos semanales y las actividades especiales.
• ANUNCIOS Y GALERÍA: comunicados de la iglesia y fotografías de nuestra comunidad.
• SALMO DEL DÍA: cada día un salmo con su reflexión; si quieres, te avisamos con una notificación.
• PRÉDICAS: mira o escucha los mensajes de nuestros cultos (video, YouTube, Facebook o audio), organizados por mes y año.
• MINISTERIOS: conoce Generación de Fuego, Escuela de Líderes, Discipulado, Programa Esperanza, Evangelismo, Alabanza, Intercesión y Multimedia.
• CÉLULAS: encuentra el grupo de crecimiento más cercano a tu casa, con su ubicación en el mapa.
• PETICIÓN DE ORACIÓN: envía tu petición de forma confidencial; nuestro equipo de intercesión orará por ti.
• CONTACTO: WhatsApp, teléfono, correo, Facebook, Instagram y TikTok.

Pensada para ti:
✓ Gratis y sin anuncios.
✓ Sin registro ni contraseñas.
✓ Funciona sin conexión con la última información descargada.
✓ No pide permisos de ubicación, cámara, micrófono ni contactos.
✓ Compatible con TalkBack.

“Jehová peleará por nosotros, y nosotros estaremos tranquilos.” — Éxodo 14:14

¡Te esperamos!
```

**Notas de la versión 1.0.0**:
```
Primera versión de la app de la Comunidad Evangélica La Cosecha: horarios, eventos, prédicas, ministerios, células, contacto y peticiones de oración.
```

**Gráficos**

| Recurso | Archivo | Requisito |
|---|---|---|
| Ícono de la app | `store/play-icon-512.png` | PNG 512×512 |
| Gráfico de funciones | `store/feature-graphic-1024x500.png` | PNG/JPG 1024×500 |
| Capturas de teléfono | `store/screenshots/*.png` (1080×2400, tomadas de la versión de release) | mínimo 2 (recomendado 4–8), 9:16, entre 320 y 3840 px |

Ya incluidas: Inicio, Horarios, Eventos, Prédicas, Células (con mapa), Petición de oración y menú Más. Se pueden reemplazar
por capturas de un teléfono real. No agregar textos engañosos ni marcos con logotipos de Google.

**Categoría**: Estilo de vida · **Etiquetas**: Religión, Comunidad.

**Datos de contacto**
- Correo: `mackferson203@gmail.com` (obligatorio, será público; lo atiende Mackferson Sequeira)
- Sitio web: `https://comunidadlacosecha.com`
- Teléfono: `+505 5789 3565` (opcional; lo atiende Mackferson Sequeira)

**Política de privacidad (URL)**: `https://comunidadlacosecha.com/privacidad`
*(publicar en Vercel la versión actualizada del sitio —aviso de privacidad ampliado y la nueva página `/terminos`— antes de enviar a revisión).*

---

## 4. Contenido de la app (Play Console → Política → Contenido de la app)

| Sección | Respuesta |
|---|---|
| **Política de privacidad** | `https://comunidadlacosecha.com/privacidad` |
| **Anuncios** | No, la app no contiene anuncios. |
| **Acceso a la app** | Toda la funcionalidad está disponible sin restricciones (no hay inicio de sesión). |
| **Clasificación del contenido** | Ver sección 5. |
| **Público objetivo** | Edades: **13–15, 16–17 y 18+**. ¿Atrae a niños? **No** (evita el programa de Familias; el contenido es apto para todo público). |
| **Apps de noticias** | No. |
| **ID de publicidad** | No usa el ID de publicidad (el permiso `AD_ID` está bloqueado). |
| **Apps gubernamentales** | No. |
| **Funciones financieras** | Ninguna. |
| **Salud** | Ninguna. |
| **Seguridad de los datos** | Ver sección 6. |

## 5. Cuestionario de clasificación (IARC)

- Categoría: **Todas las demás apps** (referencia/estilo de vida; no es juego).
- Violencia, miedo, sexualidad, lenguaje soez, drogas, alcohol, tabaco: **No**.
- Apuestas o simulación de apuestas: **No**.
- ¿Los usuarios pueden interactuar o intercambiar contenido entre sí? **No** (la petición de oración solo llega
  al equipo de la iglesia; nadie más la ve).
- ¿Comparte la ubicación del usuario con otros? **No**.
- ¿Permite compras digitales? **No**.
- Contenido generado por usuarios visible públicamente: **No**.
- Resultado esperado: **Para todos / PEGI 3 / ESRB Everyone**.

## 6. Seguridad de los datos (Data safety)

**¿La app recopila o comparte alguno de los tipos de datos de usuario requeridos?** Sí.
**¿Todos los datos se encriptan en tránsito?** Sí (HTTPS).
**¿Ofrecen una forma de solicitar la eliminación de datos?** Sí — por correo a
`mackferson203@gmail.com` (también desde Ajustes → «Solicitar eliminación de mis datos»).
Las peticiones se eliminan solas a los 3 meses.
**¿Se comparten datos con terceros?** **No** (Supabase, Expo y Firebase Cloud Messaging actúan como proveedores de
servicio, lo que Google no considera «compartir»).

| Tipo de dato (Play) | ¿Recopilado? | ¿Compartido? | ¿Opcional? | Finalidad | Notas |
|---|---|---|---|---|---|
| Información personal → **Nombre** | Sí | No | Sí | Funcionalidad de la app | Solo si la persona lo escribe en la petición de oración. |
| Información personal → **Dirección de correo** | Sí | No | Sí | Funcionalidad de la app (contacto pastoral) | Campo opcional «teléfono o correo». |
| Información personal → **Número de teléfono** | Sí | No | Sí | Funcionalidad de la app (contacto pastoral) | Campo opcional «teléfono o correo». |
| Mensajes → **Otros mensajes en la app** | Sí | No | Sí | Funcionalidad de la app | Texto de la petición de oración (solo si se envía una). |
| Actividad en la app → **Interacciones con la app** | Sí | No | Sí (se desactiva en Ajustes) | Estadísticas | Pantallas abiertas y toques en botones de contacto, redes y «Ver en YouTube/Facebook». |
| Identificadores del dispositivo u otros → **ID del dispositivo u otro** | Sí | No | Sí (se desactiva en Ajustes) | Estadísticas · **Funcionalidad de la app** | Identificador aleatorio generado por la app (no es el ID de Android ni el de publicidad) y, solo si la persona activa las notificaciones, el token de notificaciones de Expo/FCM. |

**No recopila**: ubicación, contactos, fotos/videos, archivos, audio, calendario, información financiera,
de salud, historial web, ID de publicidad ni registros de fallos.

**Reproductores de YouTube y Facebook y mapas de Google**: son contenido de esas empresas que se carga solo cuando la
persona lo abre (y las miniaturas de YouTube); la app no recibe ni envía datos del usuario a través de ellos, así que no se
declaran como datos recopilados o compartidos por la app. El aviso de privacidad sí lo explica y enlaza sus políticas.
El audio de las prédicas se **reproduce**, no se graba: la app no tiene permiso de micrófono.

**Procesamiento efímero**: No. **Tratamiento de datos de menores**: no está dirigida a menores de 13 años.

**Notificaciones (v1.1.0)**: se usa Firebase **solo** para Cloud Messaging (sin Google Analytics de Firebase ni
Crashlytics). El permiso `POST_NOTIFICATIONS` se pide únicamente cuando la persona toca «Activar notificaciones».

> Importante: si en el futuro se agregan funciones (inicio de sesión, analítica de terceros como Firebase Analytics o
> Sentry), hay que actualizar esta sección y el aviso de privacidad **antes** de publicar la versión.

## 7. Requisitos previos a la publicación

- [ ] **v1.1.0 (Salmo del día)**: seguir `NOTIFICACIONES.md` (migración 008, Firebase, EAS, prueba en teléfono, nuevo `.aab`).

- [ ] Ejecutar en el SQL Editor de Supabase `supabase/009_contact_email.sql` (nuevo correo de contacto; el teléfono ya lo puso el 007), o cambiarlos en el panel → Contenido del sitio.
- [ ] Ejecutar en el SQL Editor de Supabase `supabase/006_sermon_audio_youtube.sql` (agrega audio MP3 y YouTube a las prédicas y permite subir MP3).
- [ ] Publicar en el sitio la versión actualizada de `/privacidad` y la nueva página `/terminos`.
- [ ] Publicar el sitio con el nuevo endpoint `/api/sermon-videos.json` (permite reproducir dentro de la app los videos de Facebook guardados como enlace «Compartir»).
- [ ] Crear el proyecto en EAS (`npx eas-cli@latest init --id <id>`) y compilar el AAB (`npm run build:android`).
- [ ] Crear la app en Play Console, subir el AAB a **Prueba interna** y activar **Play App Signing**.
- [ ] Completar Ficha, Contenido de la app (secciones 4–6) y precio (Gratis) / países (Nicaragua u otros).
- [ ] Cuenta personal nueva: prueba cerrada con ≥ 12 testers durante ≥ 14 días antes de pedir producción.
- [ ] Revisar con asesoría legal el aviso de privacidad (Ley N.º 787 de Nicaragua), como ya indica el sitio.
