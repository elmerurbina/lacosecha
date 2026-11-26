/** Células (equivale a src/pages/celulas.astro). */
import { StyleSheet, View } from 'react-native';
import { CellCard } from '../components/CellCard';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { Body, Button, Empty, SectionHeading, Title } from '../components/ui';
import { refreshAll, useContent } from '../hooks/useContent';
import { openLink } from '../lib/links';
import { colors, radius } from '../lib/theme';
import { links } from '../lib/utils';

export default function Celulas() {
  const cells = useContent('cells');
  const { data: site } = useContent('site');
  const l = links(site);
  return (
    <Screen offline={cells.offline} onRefresh={() => refreshAll(['cells', 'site'])}>
      <SectionHeading
        eyebrow="Células · Grupos de crecimiento"
        title="La iglesia también se reúne en casa"
        lead="Nos reunimos en hogares de diferentes sectores de Juigalpa para orar, estudiar la Palabra y compartir como familia."
      />
      {cells.data.length ? (
        <View style={{ gap: 14 }}>{cells.data.map((c) => <CellCard key={c.id} cell={c} />)}</View>
      ) : (
        <Empty title="Pronto publicaremos nuestras células." text="Escríbenos y te conectamos con la más cercana." />
      )}
      <View style={styles.join}>
        <View style={styles.icon}><Icon name="people" size={30} /></View>
        <Title size={22}>¿Quieres unirte a una célula?</Title>
        <Body muted>Escríbenos por WhatsApp y te conectamos con la más cercana.</Body>
        <Button label="Quiero unirme" icon="logo-whatsapp" onPress={() => openLink(l.whatsapp, 'whatsapp', '/app/celulas')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  join: { marginTop: 32, padding: 20, gap: 10, borderRadius: radius.lg, backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.lineGold },
  icon: { width: 60, height: 60, borderRadius: 18, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center' },
});
