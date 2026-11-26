/**
 * Aviso de privacidad dentro de la app (requisito de Google Play: debe ser accesible
 * desde la app y coincidir con la sección «Seguridad de los datos» de la ficha).
 * Basado en src/pages/privacidad.astro, ampliado con lo específico de la app.
 */
import { StyleSheet, Text } from 'react-native';
import { Screen } from '../components/Screen';
import { Body, Button, Title } from '../components/ui';
import { useContent } from '../hooks/useContent';
import { PRIVACY_URL } from '../lib/config';
import { openLink } from '../lib/links';
import { colors, fonts } from '../lib/theme';

export const PRIVACY_UPDATED = '26 de noviembre de 2026';

export default function Privacidad() {
  const { data: site } = useContent('site');
  return (
    <Screen>
      <Title size={28}>Aviso de privacidad</Title>
      <Text style={styles.updated}>Última actualización: {PRIVACY_UPDATED}</Text>
      <Body>
        La {site.name} respeta tu privacidad. Este aviso explica qué información recopilamos a través de la
        aplicación móvil y del sitio web, y cómo la utilizamos.
      </Body>

      <H>Información que recopilamos</H>
      <Body>
        <B>Peticiones de oración.</B> Si envías una petición puedes proporcionarnos, de forma voluntaria, tu nombre,
        un teléfono o correo de contacto y el contenido de tu petición. Ningún campo, salvo la petición, es obligatorio.
      </Body>
      <Body>
        <B>Estadísticas anónimas de uso.</B> Registramos qué pantallas se abren y los toques en botones de contacto
        y redes sociales, junto con un identificador aleatorio generado por la app y otro por sesión. No incluyen tu
        nombre, teléfono, correo, ubicación ni identificadores publicitarios. Puedes desactivarlas en
        «Más → Ajustes y acerca de».
      </Body>
      <Body>
        <B>No recopilamos</B> tu ubicación, contactos, fotos, archivos, micrófono ni cámara. La app no tiene cuentas de
        usuario, no muestra publicidad y no pide permisos especiales del teléfono.
      </Body>

      <H>Finalidad</H>
      <Body>
        Las peticiones de oración se utilizan únicamente para que nuestro equipo pastoral y de intercesión ore por ti
        y, si así lo indicas, se comunique contigo. Las estadísticas anónimas nos ayudan a saber qué secciones son útiles.
        No vendemos ni compartimos tu información con terceros para publicidad.
      </Body>

      <H>Dónde se guarda</H>
      <Body>
        La información se transmite cifrada (HTTPS) y se almacena en nuestro proveedor de base de datos (Supabase).
        La app guarda en tu teléfono una copia del contenido público (horarios, eventos, prédicas) para funcionar sin
        conexión; puedes borrarla desde Ajustes o desinstalando la app.
      </Body>

      <H>Servicios de terceros</H>
      <Body>
        Los mapas se muestran con Google Maps y algunas prédicas con el reproductor de Facebook. Esos contenidos se cargan
        solo cuando abres un mapa o reproduces un video, y se rigen por las políticas de privacidad de Google y Meta.
        Los botones de WhatsApp, teléfono, correo y redes abren las aplicaciones correspondientes.
      </Body>

      <H>Conservación</H>
      <Body>
        Las peticiones de oración se eliminan automáticamente después de tres (3) meses desde su envío. Las estadísticas
        anónimas se conservan de forma agregada para fines estadísticos.
      </Body>

      <H>Acceso y seguridad</H>
      <Body>
        Solo el personal administrativo autorizado puede consultar las peticiones, mediante un panel protegido con
        autenticación. Las peticiones nunca se publican en la app ni en el sitio web.
      </Body>

      <H>Menores de edad</H>
      <Body>
        La app está dirigida al público general. Si eres menor de edad, te pedimos enviar peticiones de oración con
        la ayuda de tu madre, padre o tutor.
      </Body>

      <H>Tus derechos</H>
      <Body>
        Puedes solicitar la consulta, corrección o eliminación de tu información escribiendo a{' '}
        <Text style={styles.link} onPress={() => openLink(`mailto:${site.email}`)} accessibilityRole="link">{site.email}</Text>.
        Responderemos en un plazo razonable conforme a la Ley N.º 787 de Protección de Datos Personales de Nicaragua.
      </Body>

      <Button variant="ghost" icon="open-outline" label="Ver el aviso en el sitio web" onPress={() => openLink(PRIVACY_URL)} style={{ marginTop: 24 }} />
    </Screen>
  );
}

const H = ({ children }: { children: string }) => <Text style={styles.h2} accessibilityRole="header">{children}</Text>;
const B = ({ children }: { children: string }) => <Text style={{ fontFamily: fonts.bold, color: colors.white }}>{children}</Text>;

const styles = StyleSheet.create({
  updated: { fontFamily: fonts.body, color: colors.muted, fontSize: 13, marginTop: 4, marginBottom: 16 },
  h2: { fontFamily: fonts.display, color: colors.gold, fontSize: 20, marginTop: 22, marginBottom: 6 },
  link: { color: colors.gold, fontFamily: fonts.bold, textDecorationLine: 'underline' },
});
