/** Piezas de interfaz reutilizables: texto, botones, tarjetas, encabezados y estados vacíos. */
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type TextProps, type ViewStyle } from 'react-native';
import { HIT, colors, fonts, radius } from '../lib/theme';
import { Icon, type IoniconName } from './Icon';

export function Eyebrow({ children }: { children: ReactNode }) {
  return <Text style={s.eyebrow}>{children}</Text>;
}

export function Title({ children, size = 26, style, ...rest }: TextProps & { size?: number }) {
  return (
    <Text accessibilityRole="header" style={[s.title, { fontSize: size, lineHeight: size * 1.22 }, style]} {...rest}>
      {children}
    </Text>
  );
}

export function Body({ children, muted, style, ...rest }: TextProps & { muted?: boolean }) {
  return <Text style={[s.body, muted && s.muted, style]} {...rest}>{children}</Text>;
}

export function SectionHeading({ eyebrow, title, lead }: { eyebrow?: string; title: string; lead?: string }) {
  return (
    <View style={s.heading}>
      {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
      <Title size={24}>{title}</Title>
      {lead ? <Body muted>{lead}</Body> : null}
    </View>
  );
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  icon?: IoniconName;
  variant?: 'gold' | 'ghost';
  small?: boolean;
  disabled?: boolean;
  loading?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function Button({ label, onPress, icon, variant = 'gold', small, disabled, loading, accessibilityHint, style, testID }: ButtonProps) {
  const gold = variant === 'gold';
  const fg = gold ? colors.onGold : colors.white;
  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      android_ripple={{ color: gold ? 'rgba(0,0,0,0.15)' : colors.goldSoft }}
      style={({ pressed }) => [
        s.btn,
        gold ? s.btnGold : s.btnGhost,
        small && s.btnSmall,
        (disabled || loading) && { opacity: 0.6 },
        pressed && { opacity: 0.85 },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : icon ? <Icon name={icon} size={small ? 16 : 18} color={gold ? colors.onGold : colors.gold} /> : null}
      <Text style={[s.btnText, { color: fg }, small && { fontSize: 14 }]}>{label}</Text>
    </Pressable>
  );
}

export function Card({ children, style, featured }: { children: ReactNode; style?: StyleProp<ViewStyle>; featured?: boolean }) {
  return <View style={[s.card, featured && { borderColor: colors.lineGold }, style]}>{children}</View>;
}

export function Empty({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <View style={s.empty}>
      <Body style={{ color: colors.white, textAlign: 'center' }}>{title}</Body>
      {text ? <Body muted style={{ textAlign: 'center' }}>{text}</Body> : null}
      {children}
    </View>
  );
}

export function OfflineNotice({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <View style={s.offline} accessibilityRole="alert">
      <Icon name="cloud-offline-outline" size={18} color={colors.muted} />
      <Body muted style={{ flex: 1, fontSize: 13 }}>Sin conexión. Se muestra la última información guardada.</Body>
    </View>
  );
}

export function Chip({ label, icon }: { label: string; icon?: IoniconName }) {
  return (
    <View style={s.chip}>
      {icon ? <Icon name={icon} size={14} /> : null}
      <Text style={s.chipText}>{label}</Text>
    </View>
  );
}

export const s = StyleSheet.create({
  eyebrow: { fontFamily: fonts.bold, color: colors.gold, fontSize: 12, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 },
  title: { fontFamily: fonts.display, color: colors.white },
  body: { fontFamily: fonts.body, color: colors.text, fontSize: 15.5, lineHeight: 23 },
  muted: { color: colors.muted },
  heading: { gap: 6, marginBottom: 18 },
  btn: {
    minHeight: HIT, paddingHorizontal: 20, borderRadius: radius.pill, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 8, overflow: 'hidden',
  },
  btnSmall: { paddingHorizontal: 16 },
  btnGold: { backgroundColor: colors.gold },
  btnGhost: { borderWidth: 1, borderColor: colors.lineGold, backgroundColor: 'transparent' },
  btnText: { fontFamily: fonts.bold, fontSize: 15 },
  card: { backgroundColor: colors.surface2, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  empty: {
    padding: 24, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.line,
    alignItems: 'center', gap: 8,
  },
  offline: {
    flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: radius.sm,
    backgroundColor: colors.surface3, marginBottom: 12,
  },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: radius.pill, backgroundColor: colors.goldSoft, borderWidth: 1, borderColor: colors.lineGold, alignSelf: 'flex-start',
  },
  chipText: { fontFamily: fonts.medium, color: colors.white, fontSize: 13 },
});
