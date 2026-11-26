/** Contacto (equivale a src/pages/contacto.astro). */
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Icon } from '../components/Icon';
import { ContactLinks } from '../components/Lists';
import { Screen } from '../components/Screen';
import { Body, Button, SectionHeading, Title } from '../components/ui';
import { useContent } from '../hooks/useContent';
import { colors, radius } from '../lib/theme';

export default function Contacto() {
  const site = useContent('site');
  return (
    <Screen offline={site.offline} onRefresh={site.refresh}>
      <SectionHeading eyebrow="Contacto" title="Estamos para servirte" lead="Escríbenos, llámanos o visítanos. También puedes enviarnos tu petición de oración." />
      <ContactLinks site={site.data} />
      <View style={styles.card}>
        <View style={styles.icon}><Icon name="hand-left" size={26} color={colors.onGold} /></View>
        <Title size={22}>Petición de oración</Title>
        <Body muted>“Orad unos por otros” — Santiago 5:16. Nuestro equipo de intercesión orará por tu necesidad.</Body>
        <Button label="Enviar petición de oración" icon="heart" onPress={() => router.push('/oracion')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 28, padding: 20, gap: 10, borderRadius: radius.lg, backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.lineGold },
  icon: { width: 52, height: 52, borderRadius: 16, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
});
