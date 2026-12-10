/** Menú «Más»: el resto de secciones del sitio, redes y ajustes. */
import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, type IoniconName } from '../../components/Icon';
import { Screen } from '../../components/Screen';
import { Button } from '../../components/ui';
import { useContent } from '../../hooks/useContent';
import { openLink } from '../../lib/links';
import { HIT, colors, fonts, radius } from '../../lib/theme';

const ITEMS: { href: Href; icon: IoniconName; label: string; text: string }[] = [
  { href: '/salmo', icon: 'book-outline', label: 'Salmo del día', text: 'Un salmo y una reflexión cada día' },
  { href: '/quienes-somos', icon: 'book', label: 'Quiénes somos', text: 'Historia, misión, visión y liderazgo' },
  { href: '/ministerios', icon: 'people', label: 'Ministerios', text: 'Hay un lugar para ti' },
  { href: '/celulas', icon: 'home', label: 'Células', text: 'Grupos de crecimiento en hogares' },
  { href: '/contacto', icon: 'call', label: 'Contacto', text: 'WhatsApp, teléfono, correo y redes' },
  { href: '/oracion', icon: 'heart', label: 'Petición de oración', text: 'Oramos por ti' },
  { href: '/privacidad', icon: 'shield-checkmark', label: 'Aviso de privacidad', text: 'Cómo tratamos tu información' },
  { href: '/terminos', icon: 'document-text', label: 'Términos y condiciones', text: 'Condiciones de uso de la app' },
  { href: '/ajustes', icon: 'settings', label: 'Ajustes y acerca de', text: 'Notificaciones, estadísticas y versión' },
];

export default function Mas() {
  const { data: site } = useContent('site');
  return (
    <Screen>
      <View style={{ gap: 10 }}>
        {ITEMS.map((it) => (
          <Pressable
            key={it.label}
            onPress={() => router.push(it.href)}
            android_ripple={{ color: colors.goldSoft }}
            style={styles.item}
            accessibilityRole="button"
            accessibilityLabel={`${it.label}. ${it.text}`}
          >
            <View style={styles.icon}><Icon name={it.icon} size={22} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>{it.label}</Text>
              <Text style={styles.text}>{it.text}</Text>
            </View>
            <Icon name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
        ))}
      </View>

      <View style={styles.social}>
        <Button small variant="ghost" icon="logo-facebook" label="Facebook" onPress={() => openLink(site.social.facebook, 'facebook', '/app/mas')} />
        <Button small variant="ghost" icon="logo-instagram" label="Instagram" onPress={() => openLink(site.social.instagram, 'instagram', '/app/mas')} />
        <Button small variant="ghost" icon="logo-tiktok" label="TikTok" onPress={() => openLink(site.social.tiktok, 'tiktok', '/app/mas')} />
      </View>
      <Text style={styles.motto}>“{site.motto}”</Text>
      <Text style={styles.ref}>{site.mottoRef}</Text>
      <Text style={styles.foot}>{site.denomination} · {site.city}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, minHeight: HIT + 16, borderRadius: radius.md,
    backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.line, overflow: 'hidden',
  },
  icon: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.bold, color: colors.white, fontSize: 16 },
  text: { fontFamily: fonts.body, color: colors.muted, fontSize: 13 },
  social: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 28 },
  motto: { fontFamily: fonts.displayItalic, color: colors.goldLight, fontSize: 17, textAlign: 'center', marginTop: 24 },
  ref: { fontFamily: fonts.bold, color: colors.muted, fontSize: 12, letterSpacing: 2, textAlign: 'center', marginTop: 4 },
  foot: { fontFamily: fonts.body, color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 12 },
});
