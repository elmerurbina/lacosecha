/**
 * Aviso de privacidad dentro de la app (requisito de Google Play: debe ser accesible
 * desde la app y coincidir con la sección «Seguridad de los datos» de la ficha).
 * El texto es el mismo del sitio (lib/legal.ts).
 */
import { router } from 'expo-router';
import { LegalDoc } from '../components/LegalDoc';
import { Screen } from '../components/Screen';
import { Button } from '../components/ui';
import { useContent } from '../hooks/useContent';
import { PRIVACY_URL } from '../lib/config';
import { privacySections } from '../lib/legal';
import { openLink } from '../lib/links';

export default function Privacidad() {
  const { data: site } = useContent('site');
  return (
    <Screen>
      <LegalDoc title="Aviso de privacidad" sections={privacySections(site)} />
      <Button variant="ghost" icon="document-text" label="Términos y condiciones" onPress={() => router.push('/terminos')} style={{ marginTop: 24 }} />
      <Button variant="ghost" icon="open-outline" label="Ver el aviso en el sitio web" onPress={() => openLink(PRIVACY_URL)} style={{ marginTop: 8 }} />
    </Screen>
  );
}
