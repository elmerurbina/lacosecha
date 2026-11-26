/**
 * Imagen con caché en disco y marcador de posición (equivalente a SmartImage.astro):
 * si no hay imagen o no carga, muestra la espiga de La Cosecha sobre fondo oscuro.
 */
import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fonts } from '../lib/theme';
import { Icon } from './Icon';

type Props = {
  src?: string | null;
  alt: string;
  ratio?: number;
  label?: string;
  style?: StyleProp<ViewStyle>;
  contentFit?: 'cover' | 'contain';
};

export function SmartImage({ src, alt, ratio = 16 / 9, label, style, contentFit = 'cover' }: Props) {
  const [failed, setFailed] = useState(false);
  const show = !!src && !failed;
  return (
    <View style={[styles.box, { aspectRatio: ratio }, style]}>
      {show ? (
        <Image
          source={{ uri: src }}
          style={StyleSheet.absoluteFill}
          contentFit={contentFit}
          transition={200}
          cachePolicy="disk"
          onError={() => setFailed(true)}
          accessible
          accessibilityLabel={alt}
          accessibilityRole="image"
        />
      ) : (
        <View style={styles.placeholder} accessible accessibilityRole="image" accessibilityLabel={alt}>
          <Icon name="leaf" size={30} color={colors.gold} />
          {label ? <Text style={styles.label} numberOfLines={2}>{label}</Text> : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: '100%', backgroundColor: colors.surface3, overflow: 'hidden' },
  placeholder: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 12 },
  label: { fontFamily: fonts.displayItalic, color: colors.muted, fontSize: 15, textAlign: 'center' },
});
