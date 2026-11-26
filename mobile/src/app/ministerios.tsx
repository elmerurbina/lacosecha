/** Ministerios (equivale a src/pages/ministerios.astro). */
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { MinistryCard } from '../components/MinistryCard';
import { Screen } from '../components/Screen';
import { Body, Button, Eyebrow, SectionHeading, Title } from '../components/ui';
import { refreshAll, useContent } from '../hooks/useContent';
import { colors, radius } from '../lib/theme';

export default function Ministerios() {
  const ministries = useContent('ministries');
  const { data: cells } = useContent('cells');
  return (
    <Screen offline={ministries.offline} onRefresh={() => refreshAll(['ministries', 'cells'])}>
      <SectionHeading eyebrow="Ministerios" title="Hay un lugar para ti" lead="Cada ministerio es una forma de crecer en la fe, servir a otros y llevar el amor de Cristo a nuestra comunidad." />
      <View style={{ gap: 14 }}>
        {ministries.data.map((m) => <MinistryCard key={m.id} ministry={m} />)}
      </View>
      <View style={styles.teaser}>
        <Eyebrow>Células</Eyebrow>
        <Title>Grupos de crecimiento</Title>
        <Body muted>
          Nos reunimos en {cells.length > 0 ? `${cells.length} hogares` : 'hogares'} de diferentes sectores de Juigalpa para orar, estudiar la Palabra y compartir como familia.
        </Body>
        <Button label="Conoce las células" icon="arrow-forward" onPress={() => router.push('/celulas')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  teaser: { marginTop: 32, padding: 20, gap: 10, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.lineGold },
});
