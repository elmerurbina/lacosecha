/** Quiénes somos (equivale a src/pages/quienes-somos.astro). */
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { SmartImage } from '../components/SmartImage';
import { Body, Eyebrow, Title } from '../components/ui';
import { refreshAll, useContent } from '../hooks/useContent';
import { resolveUrl } from '../lib/config';
import { colors, fonts, radius } from '../lib/theme';

export default function QuienesSomos() {
  const { data: site } = useContent('site');
  const about = useContent('about');
  const leaders = [
    { name: `Pastor ${site.pastor}`, role: 'Pastor general', image: resolveUrl('/images/pastor-pedro.jpg') },
    { name: `Pastora ${site.associatePastor}`, role: 'Pastora asociada', image: resolveUrl('/images/pastora-fatima.jpg') },
  ];

  return (
    <Screen offline={about.offline} onRefresh={() => refreshAll(['about', 'site'])}>
      <Eyebrow>Quiénes somos</Eyebrow>
      <Title size={30}>Una comunidad de fe en Juigalpa</Title>
      <Body muted style={{ marginTop: 8 }}>{site.description}</Body>

      {about.data.map((s, i) => (
        <View key={s.id} style={styles.section}>
          <View style={styles.media}>
            <SmartImage src={s.image} alt={s.title} label={s.eyebrow} ratio={5 / 4} />
            <Text style={styles.num} importantForAccessibility="no">{String(i + 1).padStart(2, '0')}</Text>
          </View>
          <Eyebrow>{s.eyebrow}</Eyebrow>
          <Title>{s.title}</Title>
          <Text style={styles.subtitle}>{s.subtitle}</Text>
          <Body>{s.body}</Body>
          {s.list?.length ? (
            <View style={styles.values}>
              {s.list.map((v) => (
                <View key={v} style={styles.value}>
                  <Icon name="checkmark" size={16} />
                  <Text style={styles.valueText}>{v}</Text>
                </View>
              ))}
            </View>
          ) : null}
          {s.id === 'liderazgo' ? (
            <View style={styles.leaders}>
              {leaders.map((p) => (
                <View key={p.name} style={styles.leader}>
                  <SmartImage src={p.image} alt={p.name} label={p.name} ratio={1} />
                  <View style={{ padding: 10 }}>
                    <Text style={styles.leaderName}>{p.name}</Text>
                    <Text style={styles.leaderRole}>{p.role}</Text>
                  </View>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ))}

      <View style={styles.verse}>
        <Text style={styles.quote}>“{site.motto}”</Text>
        <Text style={styles.cite}>{site.mottoRef}</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 36, gap: 8 },
  media: { borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.line, marginBottom: 8 },
  num: { position: 'absolute', top: 8, left: 14, fontFamily: fonts.display, fontSize: 48, color: colors.gold, opacity: 0.85 },
  subtitle: { fontFamily: fonts.medium, color: colors.goldLight },
  values: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  value: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: colors.goldSoft, borderWidth: 1, borderColor: colors.lineGold },
  valueText: { fontFamily: fonts.bold, color: colors.white },
  leaders: { flexDirection: 'row', gap: 12, marginTop: 8 },
  leader: { flex: 1, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.line },
  leaderName: { fontFamily: fonts.bold, color: colors.white, fontSize: 14 },
  leaderRole: { fontFamily: fonts.body, color: colors.gold, fontSize: 12.5 },
  verse: { marginTop: 40, padding: 24, alignItems: 'center', borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.lineGold },
  quote: { fontFamily: fonts.displayItalic, color: colors.white, fontSize: 22, textAlign: 'center', lineHeight: 30 },
  cite: { fontFamily: fonts.bold, color: colors.gold, letterSpacing: 2, marginTop: 12, fontSize: 13 },
});
