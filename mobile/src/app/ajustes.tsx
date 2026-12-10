/** Ajustes y acerca de: notificaciones, estadísticas anónimas, borrar datos guardados y versión. */
import * as Application from 'expo-application';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Switch, Text, View } from 'react-native';
import { explainResult } from '../components/PushOptIn';
import { Screen } from '../components/Screen';
import { Body, Button, Card, Title } from '../components/ui';
import { __resetContentCache, useContent } from '../hooks/useContent';
import { usePush } from '../hooks/usePush';
import { isAnalyticsEnabled, setAnalyticsEnabled } from '../lib/analytics';
import { SITE_URL } from '../lib/config';
import { openLink } from '../lib/links';
import { allKeys, removeKeys } from '../lib/storage';
import { HIT, colors, fonts } from '../lib/theme';

export default function Ajustes() {
  const { data: site } = useContent('site');
  const [analytics, setAnalytics] = useState(true);
  const push = usePush();

  useEffect(() => { void isAnalyticsEnabled().then(setAnalytics); }, []);

  const toggle = async (on: boolean) => {
    setAnalytics(on);
    await setAnalyticsEnabled(on);
  };

  const clearData = () => {
    Alert.alert('Borrar datos guardados', 'Se borrará la copia sin conexión del contenido y las imágenes guardadas. Se volverán a descargar al abrir cada sección.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: async () => {
          const keys = (await allKeys()).filter((k) => k.startsWith('lc-cache:'));
          await removeKeys([...keys]);
          __resetContentCache();
          await Promise.all([Image.clearDiskCache(), Image.clearMemoryCache()]).catch(() => {});
          Alert.alert('Listo', 'Los datos guardados se borraron.');
        },
      },
    ]);
  };

  const version = `${Application.nativeApplicationVersion ?? '1.0.0'} (${Application.nativeBuildVersion ?? '1'})`;

  return (
    <Screen>
      {push.status && push.status !== 'unsupported' ? (
        <Card style={styles.card}>
          <Title size={20}>Notificaciones</Title>
          <View style={styles.row}>
            <Text style={styles.label} nativeID="lbl-push">Salmo del día</Text>
            <Switch
              value={push.status === 'enabled'}
              disabled={push.busy}
              onValueChange={async (on) => { if (on) explainResult(await push.enable()); else await push.disable(); }}
              accessibilityLabelledBy="lbl-push"
              accessibilityLabel="Recibir el salmo del día como notificación"
              trackColor={{ true: colors.goldDark, false: colors.surface3 }}
              thumbColor={push.status === 'enabled' ? colors.gold : colors.muted}
              testID="push-switch"
            />
          </View>
          <Body muted style={{ fontSize: 13.5 }}>
            {push.status === 'denied'
              ? 'Las notificaciones están bloqueadas en los ajustes de Android. Vuelve a activarlas aquí y permite las notificaciones de La Cosecha.'
              : 'Una notificación al día con el salmo y su reflexión. Al desactivarla se borra del servidor el identificador de notificaciones de este teléfono.'}
          </Body>
        </Card>
      ) : null}

      <Card style={styles.card}>
        <Title size={20}>Privacidad</Title>
        <View style={styles.row}>
          <Text style={styles.label} nativeID="lbl-analytics">Enviar estadísticas anónimas de uso</Text>
          <Switch
            value={analytics}
            onValueChange={toggle}
            accessibilityLabelledBy="lbl-analytics"
            accessibilityLabel="Enviar estadísticas anónimas de uso"
            trackColor={{ true: colors.goldDark, false: colors.surface3 }}
            thumbColor={analytics ? colors.gold : colors.muted}
          />
        </View>
        <Body muted style={{ fontSize: 13.5 }}>
          Solo pantallas vistas y toques en botones de contacto, con un identificador aleatorio. Al desactivarlas se borra ese identificador.
        </Body>
        <Button variant="ghost" icon="shield-checkmark" label="Aviso de privacidad" onPress={() => router.push('/privacidad')} />
        <Button variant="ghost" icon="document-text" label="Términos y condiciones" onPress={() => router.push('/terminos')} />
        <Button variant="ghost" icon="mail" label="Solicitar eliminación de mis datos" onPress={() => openLink(`mailto:${site.email}?subject=${encodeURIComponent('Solicitud de eliminación de datos (app)')}`)} />
      </Card>

      <Card style={styles.card}>
        <Title size={20}>Almacenamiento</Title>
        <Body muted style={{ fontSize: 13.5 }}>La app guarda el contenido público para que puedas verlo sin conexión.</Body>
        <Button variant="ghost" icon="refresh" label="Borrar datos guardados" onPress={clearData} />
      </Card>

      <Card style={styles.card}>
        <Title size={20}>Acerca de</Title>
        <Body>{site.name}</Body>
        <Body muted>{site.denomination} · {site.city}</Body>
        <Body muted>Versión {version}</Body>
        <Button variant="ghost" icon="open-outline" label="Sitio web" onPress={() => openLink(SITE_URL)} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 10, marginBottom: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: HIT },
  label: { flex: 1, fontFamily: fonts.medium, color: colors.white, fontSize: 15 },
});
