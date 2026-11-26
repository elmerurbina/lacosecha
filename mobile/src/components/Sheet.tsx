/** Hoja inferior modal accesible (equivale a los «popover» de la web). */
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HIT, colors, radius } from '../lib/theme';
import { Icon } from './Icon';

export function Sheet({ visible, onClose, children, accent = colors.gold }: { visible: boolean; onClose: () => void; children: ReactNode; accent?: string }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Cerrar" accessibilityRole="button" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 20, borderTopColor: accent }]} accessibilityViewIsModal>
        <View style={styles.top}>
          <View style={[styles.swatch, { backgroundColor: accent }]} />
          <Pressable onPress={onClose} style={styles.close} accessibilityRole="button" accessibilityLabel="Cerrar" hitSlop={8}>
            <Icon name="close" size={22} color={colors.white} />
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={{ gap: 12 }}>{children}</ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: {
    backgroundColor: colors.surface2, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg,
    borderTopWidth: 3, paddingHorizontal: 20, paddingTop: 8, maxHeight: '80%',
  },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  swatch: { width: 36, height: 6, borderRadius: 3 },
  close: { width: HIT, height: HIT, alignItems: 'center', justifyContent: 'center', marginRight: -12 },
});
