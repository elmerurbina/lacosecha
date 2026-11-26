/** Petición de oración (sección #oracion de src/pages/contacto.astro). */
import { KeyboardAvoidingView, Platform } from 'react-native';
import { PrayerForm } from '../components/PrayerForm';
import { Screen } from '../components/Screen';
import { Body, SectionHeading } from '../components/ui';
import { useContent } from '../hooks/useContent';
import { openLink } from '../lib/links';
import { links } from '../lib/utils';

export default function Oracion() {
  const { data: site } = useContent('site');
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <SectionHeading eyebrow="Oración" title="¿Podemos orar por ti?" lead="“Orad unos por otros” — Santiago 5:16. Nuestro equipo de intercesión orará por tu necesidad." />
        <Body muted style={{ marginBottom: 16, fontSize: 14 }}>
          Tu petición llega solo al equipo pastoral. No se publica en la app ni en el sitio web.
        </Body>
        <PrayerForm onWhatsApp={() => openLink(links(site).whatsapp, 'whatsapp', '/app/oracion')} />
      </Screen>
    </KeyboardAvoidingView>
  );
}
