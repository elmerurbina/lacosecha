/**
 * Textos legales (aviso de privacidad y términos y condiciones).
 *
 * Una sola fuente para el sitio (src/pages/privacidad.astro y terminos.astro) y la app
 * (mobile/src/lib/legal.ts es una copia exacta): así ambos dicen lo mismo y coinciden con
 * la sección «Seguridad de los datos» de Google Play (mobile/FUNCIONALIDADES.md).
 * Si cambias algo aquí, copia el archivo a la app y actualiza LEGAL_UPDATED.
 *
 * TODO: revisar con asesoría legal conforme a la Ley N.º 787 de Protección de Datos Personales de Nicaragua.
 */

export const LEGAL_UPDATED = '17 de diciembre de 2026';

export type LegalBlock =
  | string
  | { lead: string; text: string }
  | { list: string[] }
  | { links: { label: string; url: string }[] };

export interface LegalSection {
  title: string;
  blocks: LegalBlock[];
}

interface Org {
  name: string;
  address: string;
  city: string;
  email: string;
}

const SITE = 'https://comunidadlacosecha.com';

export function privacySections(o: Org): LegalSection[] {
  return [
    {
      title: 'Quiénes somos',
      blocks: [
        `La ${o.name} (${o.address}, ${o.city}) es responsable de la información que se recopila a través del sitio web ${SITE.replace('https://', '')} y de la aplicación móvil «La Cosecha» para Android. Este aviso explica qué información recopilamos, para qué la usamos, con quién la compartimos y cómo puedes ejercer tus derechos.`,
      ],
    },
    {
      title: 'Información que recopilamos',
      blocks: [
        { lead: 'Peticiones de oración.', text: 'Si envías una petición, nos proporcionas de forma voluntaria el texto de tu petición (obligatorio) y, si quieres, tu nombre y un teléfono o correo de contacto. También guardamos si la marcaste como privada, la fecha de envío y tu aceptación de este aviso.' },
        { lead: 'Estadísticas anónimas de uso.', text: 'Registramos qué páginas o pantallas se abren y los toques en botones de contacto, redes sociales y reproductores, con la fecha y hora, la plataforma (sitio o app) y dos identificadores aleatorios: uno de la instalación o navegador y otro de la sesión. Estos identificadores no incluyen tu nombre, teléfono, correo, ubicación ni identificadores publicitarios. En la app puedes desactivarlas en «Más → Ajustes y acerca de»; al hacerlo se borra el identificador.' },
        { lead: 'Notificaciones del salmo del día (solo en la app y solo si las activas).', text: 'Si activas las notificaciones, guardamos el identificador de notificaciones que el servicio de Expo genera para tu teléfono (un código aleatorio del tipo «ExponentPushToken[…]»), el sistema operativo (Android) y la fecha del último uso de la app. No incluye tu nombre, número de teléfono, correo ni ubicación. Puedes desactivarlas en «Más → Ajustes y acerca de» o en los ajustes de Android; al desactivarlas en la app se borra ese identificador de nuestro servidor.' },
        { lead: 'Datos técnicos.', text: 'Como cualquier servicio en internet, nuestros proveedores de alojamiento pueden registrar de forma temporal datos técnicos de cada conexión (dirección IP, tipo de navegador o dispositivo) para su funcionamiento y seguridad.' },
        { lead: 'Datos que se quedan en tu teléfono.', text: 'La app guarda en tu dispositivo una copia del contenido público (horarios, eventos, prédicas, etc.) para funcionar sin conexión, tus preferencias y la cantidad de peticiones enviadas en la última hora (para evitar abusos). Esta información no se envía a nadie.' },
      ],
    },
    {
      title: 'Lo que no recopilamos',
      blocks: [
        {
          list: [
            'Tu ubicación, contactos, fotos, videos, archivos ni historial de llamadas.',
            'Acceso a la cámara o al micrófono.',
            'Identificadores publicitarios: no mostramos publicidad ni usamos servicios de publicidad.',
            'Cuentas de usuario, contraseñas ni datos de pago: no hay registro ni compras.',
          ],
        },
      ],
    },
    {
      title: 'Para qué usamos la información',
      blocks: [
        {
          list: [
            'Peticiones de oración: para que nuestro equipo pastoral y de intercesión ore por ti y, solo si dejas un contacto, se comunique contigo. La base es tu consentimiento, que das al enviarla.',
            'Estadísticas anónimas: para saber qué secciones resultan útiles y mejorar el contenido. Puedes desactivarlas en la app.',
            'Identificador de notificaciones: únicamente para enviarte el salmo del día. La base es tu consentimiento, que das al activarlas y puedes retirar cuando quieras.',
            'Datos técnicos: para mantener el servicio funcionando y protegerlo contra abusos.',
          ],
        },
        'No vendemos tu información ni la usamos para publicidad o para elaborar perfiles.',
      ],
    },
    {
      title: 'Con quién la compartimos',
      blocks: [
        'Solo con los proveedores que necesitamos para operar, que tratan la información por cuenta nuestra y bajo sus propias medidas de seguridad:',
        {
          list: [
            'Supabase: base de datos y almacenamiento de archivos (peticiones de oración, estadísticas y contenido publicado).',
            'Vercel: alojamiento del sitio web.',
            'Expo (650 Industries) y Google Firebase Cloud Messaging: entrega de las notificaciones del salmo del día a los teléfonos que las activaron. Reciben el identificador de notificaciones y el texto de la notificación.',
          ],
        },
        'Sus servidores pueden estar fuera de Nicaragua (por ejemplo, en Estados Unidos). También podríamos entregar información si una autoridad competente lo exige conforme a la ley.',
      ],
    },
    {
      title: 'Contenido de otras empresas',
      blocks: [
        'Algunos contenidos los muestran otras empresas y solo se cargan cuando tú los abres o reproduces: mapas de Google Maps, videos de YouTube (en su modo de privacidad mejorada) y videos de Facebook. Las portadas de los videos de YouTube se descargan de los servidores de Google al mostrar las prédicas y los eventos. En esos casos, Google o Meta pueden recibir tu dirección IP y datos de tu navegador conforme a sus propias políticas:',
        {
          links: [
            { label: 'Política de privacidad de Google', url: 'https://policies.google.com/privacy' },
            { label: 'Política de privacidad de Meta (Facebook)', url: 'https://www.facebook.com/privacy/policy/' },
            { label: 'Política de privacidad de Expo', url: 'https://expo.dev/privacy' },
          ],
        },
        'Los botones de WhatsApp, teléfono, correo, Google Calendar, Instagram y TikTok abren la aplicación o página correspondiente; lo que hagas allí se rige por las políticas de cada servicio.',
      ],
    },
    {
      title: 'Cuánto tiempo la conservamos',
      blocks: [
        {
          list: [
            'Peticiones de oración: se eliminan automáticamente a los tres (3) meses de su envío.',
            'Estadísticas de uso: se eliminan automáticamente a los dos (2) años.',
            'Identificador de notificaciones: hasta que desactives las notificaciones; si desinstalas la app o no la abres en seis (6) meses, se elimina automáticamente.',
            'Copia del contenido en tu teléfono: hasta que la borres desde Ajustes o desinstales la app.',
          ],
        },
      ],
    },
    {
      title: 'Seguridad',
      blocks: [
        'Toda la información viaja cifrada (HTTPS). La base de datos aplica reglas de acceso por fila: el público solo puede enviar peticiones, registrar o borrar su propio identificador de notificaciones y leer el contenido publicado; nadie puede consultar los identificadores desde internet. Solo el personal administrativo autorizado puede consultar las peticiones, mediante un panel protegido con autenticación, y nunca se publican en el sitio ni en la app. Ningún sistema es totalmente infalible, pero revisamos estas medidas de forma periódica.',
      ],
    },
    {
      title: 'Tus derechos',
      blocks: [
        'Conforme a la Ley N.º 787 de Protección de Datos Personales de Nicaragua, puedes solicitar el acceso, la corrección, la eliminación de tu información o oponerte a su uso. Como no hay cuentas de usuario, indícanos en tu mensaje la fecha aproximada y el nombre o contacto con que enviaste la petición para poder ubicarla. Responderemos en un plazo razonable.',
        'En la app también puedes, en cualquier momento, desactivar las estadísticas y borrar los datos guardados en el teléfono desde «Más → Ajustes y acerca de», o desinstalar la app.',
        { links: [{ label: `Escribir a ${o.email}`, url: `mailto:${o.email}` }] },
      ],
    },
    {
      title: 'Menores de edad',
      blocks: [
        'El sitio y la app son aptos para todo público, pero no están dirigidos a menores de 13 años, y no recopilamos a sabiendas información de ellos. Si eres menor de 18 años, te pedimos enviar peticiones de oración con el conocimiento de tu madre, padre o tutor. Si sabemos que un menor de 13 años nos envió información, la eliminaremos.',
      ],
    },
    {
      title: 'Cambios a este aviso',
      blocks: [
        'Podemos actualizar este aviso para reflejar cambios en el sitio, la app o la ley. Publicaremos la nueva versión con su fecha de actualización y, si el cambio es importante, lo avisaremos en el sitio o en la app.',
      ],
    },
  ];
}

export function termsSections(o: Org): LegalSection[] {
  return [
    {
      title: 'Aceptación',
      blocks: [
        `Estos términos regulan el uso del sitio web ${SITE.replace('https://', '')} y de la aplicación móvil «La Cosecha» para Android, ofrecidos por la ${o.name}. Al usarlos aceptas estos términos y el aviso de privacidad. Si no estás de acuerdo, te pedimos no utilizarlos.`,
      ],
    },
    {
      title: 'El servicio',
      blocks: [
        'El sitio y la app son gratuitos y tienen fines informativos y pastorales: horarios de reuniones, eventos, anuncios, prédicas, el salmo del día, ministerios, células, datos de contacto y el envío de peticiones de oración. No requieren registro, no contienen publicidad ni compras y no se venden datos.',
        'Los horarios, eventos y ubicaciones pueden cambiar. Hacemos lo posible por mantenerlos al día; ante cualquier duda, confírmalos con nosotros.',
      ],
    },
    {
      title: 'Uso permitido',
      blocks: [
        'Puedes usar el sitio y la app para fines personales y no comerciales. No está permitido:',
        {
          list: [
            'Enviar contenido falso, ofensivo, discriminatorio, violento, ilegal o que vulnere los derechos de otras personas.',
            'Hacerse pasar por otra persona o enviar datos de contacto de terceros sin su permiso.',
            'Enviar mensajes masivos o automatizados, publicidad o spam.',
            'Intentar acceder sin autorización al panel de administración, a la base de datos o a información de otras personas, o interferir con el funcionamiento del servicio.',
            'Copiar, modificar o distribuir la app o su contenido con fines comerciales.',
          ],
        },
      ],
    },
    {
      title: 'Peticiones de oración',
      blocks: [
        'Enviar una petición es voluntario. Para evitar abusos, se admiten como máximo tres (3) envíos por hora desde cada dispositivo. Las peticiones solo las lee nuestro equipo pastoral y de intercesión; nunca se publican. Podemos descartar las que no respeten estos términos.',
        { lead: 'No es un servicio de emergencias.', text: 'Las peticiones no se atienden en tiempo real y no sustituyen la ayuda médica, psicológica, legal o de las autoridades. Si tú u otra persona está en peligro, llama de inmediato a la Policía Nacional (118), a los Bomberos (115) o a la Cruz Roja (128).' },
      ],
    },
    {
      title: 'Contenido y propiedad intelectual',
      blocks: [
        `Los textos, fotografías, logotipos, prédicas y demás materiales pertenecen a la ${o.name} o a sus autores, y se comparten para edificación personal. Puedes compartir los enlaces libremente; para reproducir o redistribuir el material con otros fines, pídenos autorización. Las citas bíblicas pertenecen a los titulares de sus respectivas traducciones.`,
      ],
    },
    {
      title: 'Servicios de terceros',
      blocks: [
        'Algunas funciones usan servicios de otras empresas, que se rigen por sus propios términos: los videos de YouTube (términos de servicio de YouTube y política de privacidad de Google), los videos de Facebook, los mapas de Google Maps y los enlaces a WhatsApp, Google Calendar, Instagram y TikTok. No somos responsables de la disponibilidad ni del contenido de esos servicios.',
        {
          links: [
            { label: 'Términos de servicio de YouTube', url: 'https://www.youtube.com/t/terms' },
            { label: 'Términos adicionales de Google Maps', url: 'https://maps.google.com/help/terms_maps/' },
            { label: 'Condiciones de Meta (Facebook)', url: 'https://www.facebook.com/legal/terms' },
          ],
        },
      ],
    },
    {
      title: 'Disponibilidad y responsabilidad',
      blocks: [
        'Ofrecemos el sitio y la app «tal como están», sin garantías de que funcionen siempre sin interrupciones o errores. Podemos modificar, suspender o retirar cualquier función o contenido en cualquier momento. En la medida en que la ley lo permita, no somos responsables de daños derivados del uso o la imposibilidad de uso del servicio, ni de decisiones tomadas con base en su contenido.',
      ],
    },
    {
      title: 'Privacidad',
      blocks: ['El tratamiento de tu información se explica en el aviso de privacidad, que forma parte de estos términos.'],
    },
    {
      title: 'Cambios y legislación aplicable',
      blocks: [
        'Podemos actualizar estos términos; la versión vigente es la publicada con su fecha de actualización. Si sigues usando el sitio o la app después de un cambio, se entiende que lo aceptas. Estos términos se rigen por las leyes de la República de Nicaragua.',
      ],
    },
    {
      title: 'Contacto',
      blocks: [
        'Para cualquier pregunta sobre estos términos, escríbenos:',
        { links: [{ label: o.email, url: `mailto:${o.email}` }] },
      ],
    },
  ];
}
