/** Documento legal (aviso de privacidad o términos) a partir de lib/legal.ts. */
import { StyleSheet, Text, View } from 'react-native';
import { LEGAL_UPDATED, type LegalSection } from '../lib/legal';
import { openLink } from '../lib/links';
import { colors, fonts, HIT } from '../lib/theme';
import { Body, Title } from './ui';

export function LegalDoc({ title, sections }: { title: string; sections: LegalSection[] }) {
  return (
    <View>
      <Title size={28}>{title}</Title>
      <Text style={styles.updated}>Última actualización: {LEGAL_UPDATED}</Text>
      {sections.map((s, i) => (
        <View key={s.title}>
          <Text style={styles.h2} accessibilityRole="header">{i + 1}. {s.title}</Text>
          {s.blocks.map((b, j) =>
            typeof b === 'string' ? <Body key={j} style={styles.p}>{b}</Body>
            : 'lead' in b ? <Body key={j} style={styles.p}><Text style={styles.lead}>{b.lead}</Text> {b.text}</Body>
            : 'list' in b ? (
              <View key={j} style={styles.list}>
                {b.list.map((li) => (
                  <View key={li} style={styles.li}>
                    <Text style={styles.bullet} importantForAccessibility="no">•</Text>
                    <Body style={{ flex: 1 }}>{li}</Body>
                  </View>
                ))}
              </View>
            ) : (
              <View key={j} style={styles.list}>
                {b.links.map((l) => (
                  <Text key={l.url} style={styles.link} onPress={() => openLink(l.url)} accessibilityRole="link" suppressHighlighting>
                    {l.label}
                  </Text>
                ))}
              </View>
            ),
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  updated: { fontFamily: fonts.body, color: colors.muted, fontSize: 13, marginTop: 4, marginBottom: 8 },
  h2: { fontFamily: fonts.display, color: colors.gold, fontSize: 20, marginTop: 22, marginBottom: 6 },
  p: { marginBottom: 8 },
  lead: { fontFamily: fonts.bold, color: colors.white },
  list: { gap: 6, marginBottom: 8 },
  li: { flexDirection: 'row', gap: 8 },
  bullet: { color: colors.gold, fontFamily: fonts.bold, fontSize: 16, lineHeight: 24 },
  link: { color: colors.gold, fontFamily: fonts.bold, textDecorationLine: 'underline', fontSize: 15, minHeight: HIT, textAlignVertical: 'center' },
});
