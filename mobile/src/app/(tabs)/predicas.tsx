/**
 * Prédicas (equivale a src/pages/predicas.astro, RF-14): 4 destacadas y el catálogo
 * completo desplegable, ordenado cronológicamente y agrupado por mes y año.
 */
import { useIsFocused } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '../../components/Icon';
import { Screen } from '../../components/Screen';
import { SermonCard } from '../../components/SermonCard';
import { Body, Button, SectionHeading } from '../../components/ui';
import { refreshAll, useContent } from '../../hooks/useContent';
import { openLink } from '../../lib/links';
import { colors, fonts, radius } from '../../lib/theme';
import { groupSermons } from '../../lib/sermons';

export default function Predicas() {
  const sermons = useContent('sermons');
  const { data: site } = useContent('site');
  const [archive, setArchive] = useState(false);
  // Al cambiar de pestaña se pausan los videos y audios.
  const focused = useIsFocused();
  const { sorted, groups } = groupSermons(sermons.data);
  const featured = sorted.slice(0, 4);
  const placeholders = Math.max(0, 4 - featured.length);

  return (
    <Screen offline={sermons.offline} onRefresh={() => refreshAll(['sermons', 'site'])}>
      <SectionHeading eyebrow="Prédicas" title="La Palabra que transforma" lead="Escucha los mensajes compartidos en nuestros cultos y crece en tu fe durante la semana." />
      <View style={{ gap: 14 }}>
        {featured.map((s) => <SermonCard key={s.id} sermon={s} active={focused} />)}
        {Array.from({ length: placeholders }).map((_, i) => <SermonCard key={`ph-${i}`} />)}
      </View>

      {sorted.length > 4 ? (
        <View style={{ marginTop: 20, gap: 14 }}>
          <Button
            variant="ghost"
            label={archive ? 'Ocultar catálogo' : 'Ver todas las prédicas'}
            icon={archive ? 'chevron-up' : 'chevron-down'}
            onPress={() => setArchive(!archive)}
          />
          {archive ? groups.map(([month, list]) => (
            <View key={month} style={{ gap: 12 }}>
              <Text style={styles.month} accessibilityRole="header">{month}</Text>
              {list.map((s) => <SermonCard key={s.id} sermon={s} active={focused} />)}
            </View>
          )) : null}
        </View>
      ) : null}

      <View style={styles.fb}>
        <Icon name="logo-facebook" size={28} />
        <Body style={{ flex: 1 }}>También compartimos nuestros mensajes en Facebook.</Body>
        <Button small label="Ir a nuestra página" icon="open-outline" onPress={() => openLink(site.social.facebook, 'facebook', '/app/predicas')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  month: { fontFamily: fonts.display, color: colors.gold, fontSize: 22, marginTop: 10 },
  fb: {
    marginTop: 32, padding: 18, borderRadius: radius.lg, backgroundColor: colors.surface2, borderWidth: 1,
    borderColor: colors.line, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12,
  },
});
