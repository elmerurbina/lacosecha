import { Manrope_400Regular, Manrope_600SemiBold, Manrope_700Bold } from '@expo-google-fonts/manrope';
import { PlayfairDisplay_400Regular_Italic, PlayfairDisplay_600SemiBold } from '@expo-google-fonts/playfair-display';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { router, Stack, usePathname, type Href } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { Platform, UIManager } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { track } from '../lib/analytics';
import { configureForegroundHandler, notificationRoute, syncPushRegistration } from '../lib/notifications';
import { colors, fonts } from '../lib/theme';

void SplashScreen.preventAutoHideAsync().catch(() => {});

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

configureForegroundHandler();

export const unstable_settings = { anchor: '(tabs)' };

/** Al tocar una notificación del salmo, abre su pantalla (también si la app estaba cerrada). */
function useNotificationRouting(ready: boolean) {
  useEffect(() => { void syncPushRegistration(); }, []);
  useEffect(() => {
    // Se espera a que el navegador exista (las fuentes ya cargaron) para poder navegar.
    if (!ready) return;
    let handled: string | null = null;
    const open = (r: Notifications.NotificationResponse | null) => {
      if (!r || r.notification.request.identifier === handled) return;
      const route = notificationRoute(r.notification.request.content.data);
      if (!route) return;
      handled = r.notification.request.identifier;
      Notifications.clearLastNotificationResponse();
      setTimeout(() => router.push(route as Href), 0);
    };
    try { open(Notifications.getLastNotificationResponse()); } catch { /* sin módulo nativo */ }
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, [ready]);
}

const stackScreenOptions = {
  headerStyle: { backgroundColor: colors.black },
  headerTintColor: colors.white,
  headerTitleStyle: { fontFamily: fonts.display, fontSize: 20 },
  headerShadowVisible: false,
  contentStyle: { backgroundColor: colors.black },
  animation: 'slide_from_right' as const,
};

export default function RootLayout() {
  const [loaded, error] = useFonts({
    PlayfairDisplay_600SemiBold,
    PlayfairDisplay_400Regular_Italic,
    Manrope_400Regular,
    Manrope_600SemiBold,
    Manrope_700Bold,
  });
  const pathname = usePathname();
  useNotificationRouting(Boolean(loaded || error));

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.black).catch(() => {});
  }, []);

  useEffect(() => {
    // Si las fuentes fallan, la app sigue con las del sistema.
    if (loaded || error) SplashScreen.hide();
  }, [loaded, error]);

  useEffect(() => {
    if (pathname) void track('page_view', undefined, `/app${pathname === '/' ? '' : pathname}`);
  }, [pathname]);

  if (!loaded && !error) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack screenOptions={stackScreenOptions}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Inicio' }} />
        <Stack.Screen name="salmo" options={{ title: 'Salmo del día' }} />
        <Stack.Screen name="quienes-somos" options={{ title: 'Quiénes somos' }} />
        <Stack.Screen name="ministerios" options={{ title: 'Ministerios' }} />
        <Stack.Screen name="celulas" options={{ title: 'Células' }} />
        <Stack.Screen name="contacto" options={{ title: 'Contacto' }} />
        <Stack.Screen name="oracion" options={{ title: 'Petición de oración' }} />
        <Stack.Screen name="privacidad" options={{ title: 'Aviso de privacidad' }} />
        <Stack.Screen name="terminos" options={{ title: 'Términos y condiciones' }} />
        <Stack.Screen name="ajustes" options={{ title: 'Ajustes y acerca de' }} />
        <Stack.Screen name="+not-found" options={{ title: 'No encontrado' }} />
      </Stack>
    </SafeAreaProvider>
  );
}
