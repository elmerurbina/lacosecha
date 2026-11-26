import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import { colors, fonts } from '../../lib/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];
function icon(on: IconName, off: IconName) {
  function TabIcon({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) {
    return <Ionicons name={focused ? on : off} color={color as string} size={size} />;
  }
  return TabIcon;
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.black },
        headerTintColor: colors.white,
        headerTitleStyle: { fontFamily: fonts.display, fontSize: 20 },
        headerShadowVisible: false,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line },
        tabBarActiveTintColor: colors.gold,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11.5 },
        sceneStyle: { backgroundColor: colors.black },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Inicio', headerShown: false, tabBarIcon: icon('home', 'home-outline') }} />
      <Tabs.Screen name="horarios" options={{ title: 'Horarios', headerTitle: 'Horarios y ubicación', tabBarIcon: icon('time', 'time-outline') }} />
      <Tabs.Screen name="eventos" options={{ title: 'Eventos', headerTitle: 'Eventos y noticias', tabBarIcon: icon('calendar', 'calendar-outline') }} />
      <Tabs.Screen name="predicas" options={{ title: 'Prédicas', tabBarIcon: icon('play-circle', 'play-circle-outline') }} />
      <Tabs.Screen name="mas" options={{ title: 'Más', headerTitle: 'La Cosecha', tabBarIcon: icon('menu', 'menu-outline') }} />
    </Tabs>
  );
}
