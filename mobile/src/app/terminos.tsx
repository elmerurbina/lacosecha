/** Términos y condiciones de uso (mismo texto que /terminos del sitio, lib/legal.ts). */
import { router } from 'expo-router';
import { LegalDoc } from '../components/LegalDoc';
import { Screen } from '../components/Screen';
import { Button } from '../components/ui';
import { useContent } from '../hooks/useContent';
import { TERMS_URL } from '../lib/config';
import { termsSections } from '../lib/legal';
import { openLink } from '../lib/links';

export default function Terminos() {
  const { data: site } = useContent('site');
  return (
    <Screen>
      <LegalDoc title="Términos y condiciones" sections={termsSections(site)} />
      <Button variant="ghost" icon="shield-checkmark" label="Aviso de privacidad" onPress={() => router.push('/privacidad')} style={{ marginTop: 24 }} />
      <Button variant="ghost" icon="open-outline" label="Ver los términos en el sitio web" onPress={() => openLink(TERMS_URL)} style={{ marginTop: 8 }} />
    </Screen>
  );
}
