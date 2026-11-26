/** Contenedor de pantalla con desplazamiento, «deslizar para actualizar» y márgenes seguros (edge-to-edge). */
import { useState, type ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../lib/theme';
import { OfflineNotice } from './ui';

type Props = {
  children: ReactNode;
  onRefresh?: () => Promise<unknown>;
  offline?: boolean;
  /** Pantallas sin encabezado (Inicio) necesitan el margen de la barra de estado. */
  topInset?: boolean;
  padded?: boolean;
  testID?: string;
};

export function Screen({ children, onRefresh, offline, topInset, padded = true, testID }: Props) {
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = onRefresh
    ? async () => {
        setRefreshing(true);
        try { await onRefresh(); } finally { setRefreshing(false); }
      }
    : undefined;

  return (
    <ScrollView
      testID={testID}
      style={styles.root}
      contentContainerStyle={[
        padded && styles.padded,
        { paddingTop: (topInset ? insets.top : 0) + (padded ? 16 : 0), paddingBottom: 32 + insets.bottom },
      ]}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        handleRefresh ? (
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[colors.gold]} progressBackgroundColor={colors.surface2} tintColor={colors.gold} />
        ) : undefined
      }
    >
      {offline ? <View style={padded ? undefined : styles.padded}><OfflineNotice visible /></View> : null}
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black },
  padded: { paddingHorizontal: 16 },
});
