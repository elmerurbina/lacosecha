/**
 * Salmo del día: el salmo de hoy (o el que abrió la notificación), su reflexión
 * y los salmos anteriores. Los publica el equipo de la iglesia desde el panel.
 */
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { Icon } from '../components/Icon';
import { PushOptIn } from '../components/PushOptIn';
import { Screen } from '../components/Screen';
import { Body, Button, Card, Empty, Eyebrow, SectionHeading, Title } from '../components/ui';
import { useContent } from '../hooks/useContent';
import { psalmShareText, visiblePsalms } from '../lib/psalms';
import { colors, fonts, HIT, radius } from '../lib/theme';
import type { Psalm } from '../lib/types';
import { formatDate, nowInManagua } from '../lib/utils';

export default function Salmo() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data, offline, loading, refresh } = useContent('psalms');
  const list = visiblePsalms(data);
  const [selected, setSelected] = useState<string | null>(null);
  const current = list.find((p) => p.id === (selected ?? id)) ?? list[0];
  const others = list.filter((p) => p !== current).slice(0, 30);

  return (
    <Screen onRefresh={refresh} offline={offline} testID="salmo">
      <SectionHeading eyebrow="Salmo del día" title="Una palabra para hoy" lead="Un salmo y una reflexión de parte de nuestra iglesia." />
      {current ? (
        <PsalmView p={current} isToday={current.date === nowInManagua().iso} />
      ) : (
        <Empty
          title={loading ? 'Cargando el salmo del día…' : 'Aún no hay un salmo publicado.'}
          text={loading ? undefined : 'Vuelve pronto: cada día compartimos un salmo con su reflexión.'}
        />
      )}

      <View style={{ marginTop: 20 }}><PushOptIn /></View>

      {others.length ? (
        <View style={{ marginTop: 28, gap: 10 }}>
          <Title size={20}>Salmos anteriores</Title>
          {others.map((p) => (
            <Pressable
              key={p.id}
              onPress={() => setSelected(p.id)}
              style={({ pressed }) => [styles.item, pressed && { borderColor: colors.gold }]}
              android_ripple={{ color: colors.goldSoft }}
              accessibilityRole="button"
              accessibilityLabel={`${p.reference}, ${formatDate(p.date)}`}
              accessibilityHint="Muestra este salmo arriba"
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>{p.reference}</Text>
                <Text style={styles.itemDate}>{formatDate(p.date)}</Text>
              </View>
              <Icon name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

function PsalmView({ p, isToday }: { p: Psalm; isToday: boolean }) {
  return (
    <Card featured style={styles.card}>
      <Eyebrow>{isToday ? 'Hoy' : formatDate(p.date)}</Eyebrow>
      <Title size={26} accessibilityRole="header">{p.reference}</Title>
      {isToday ? <Text style={styles.date}>{formatDate(p.date)}</Text> : null}
      <Text style={styles.verse} testID="psalm-text">{p.text}</Text>
      <View style={styles.divider} />
      <Text style={styles.reflectionLabel}>Reflexión</Text>
      <Body>{p.reflection}</Body>
      <Button
        variant="ghost"
        icon="share-social"
        label="Compartir"
        onPress={() => void Share.share({ message: psalmShareText(p) }).catch(() => {})}
        style={{ alignSelf: 'flex-start', marginTop: 6 }}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 18, gap: 8 },
  date: { fontFamily: fonts.medium, color: colors.muted, fontSize: 13 },
  verse: { fontFamily: fonts.displayItalic, color: colors.goldLight, fontSize: 19, lineHeight: 29, marginTop: 6 },
  divider: { height: 1, backgroundColor: colors.line, marginVertical: 10 },
  reflectionLabel: { fontFamily: fonts.bold, color: colors.gold, fontSize: 12, letterSpacing: 2, textTransform: 'uppercase' },
  item: {
    minHeight: HIT, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14,
    borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface2,
  },
  itemTitle: { fontFamily: fonts.bold, color: colors.white, fontSize: 15 },
  itemDate: { fontFamily: fonts.body, color: colors.muted, fontSize: 13, marginTop: 2 },
});
