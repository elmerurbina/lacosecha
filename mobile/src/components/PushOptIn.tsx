/** Invitación a recibir el salmo del día como notificación (solo si aún no están activadas). */
import { Alert, Linking, StyleSheet, View } from 'react-native';
import { usePush } from '../hooks/usePush';
import { colors } from '../lib/theme';
import { Icon } from './Icon';
import { Body, Button, Card, Title } from './ui';

export function explainResult(r: string) {
  if (r === 'enabled') Alert.alert('¡Listo!', 'Recibirás el salmo del día en tu teléfono. Puedes desactivarlo cuando quieras en Ajustes.');
  else if (r === 'denied') {
    Alert.alert('Notificaciones bloqueadas', 'Para recibir el salmo del día, permite las notificaciones de La Cosecha en los ajustes de Android.', [
      { text: 'Ahora no', style: 'cancel' },
      { text: 'Abrir ajustes', onPress: () => void Linking.openSettings().catch(() => {}) },
    ]);
  } else if (r === 'error') Alert.alert('No se pudo activar', 'Revisa tu conexión a internet e inténtalo de nuevo.');
}

export function PushOptIn() {
  const { status, busy, enable } = usePush();
  if (status !== 'disabled' && status !== 'denied') return null;
  return (
    <Card featured style={styles.card}>
      <View style={styles.head}>
        <View style={styles.icon}><Icon name="notifications" size={20} /></View>
        <Title size={19} style={{ flex: 1 }}>Recibe el salmo cada día</Title>
      </View>
      <Body muted style={{ fontSize: 14 }}>
        Te avisamos cuando se publique el salmo del día con su reflexión. Sin anuncios; puedes desactivarlo cuando quieras.
      </Body>
      <Button
        label={status === 'denied' ? 'Permitir notificaciones' : 'Activar notificaciones'}
        icon="notifications"
        loading={busy}
        onPress={async () => explainResult(await enable())}
        testID="push-optin"
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 10 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center' },
});
