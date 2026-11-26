/** Pruebas de integración: la app completa con Expo Router (sin red, usando datos de respaldo). */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { __resetContentCache } from '../src/hooks/useContent';

import TabsLayout from '../src/app/(tabs)/_layout';
import Home from '../src/app/(tabs)/index';
import Horarios from '../src/app/(tabs)/horarios';
import Eventos from '../src/app/(tabs)/eventos';
import Predicas from '../src/app/(tabs)/predicas';
import Mas from '../src/app/(tabs)/mas';
import QuienesSomos from '../src/app/quienes-somos';
import Ministerios from '../src/app/ministerios';
import Celulas from '../src/app/celulas';
import Contacto from '../src/app/contacto';
import Oracion from '../src/app/oracion';
import Privacidad from '../src/app/privacidad';
import Ajustes from '../src/app/ajustes';

const routes = {
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': Home,
  '(tabs)/horarios': Horarios,
  '(tabs)/eventos': Eventos,
  '(tabs)/predicas': Predicas,
  '(tabs)/mas': Mas,
  'quienes-somos': QuienesSomos,
  ministerios: Ministerios,
  celulas: Celulas,
  contacto: Contacto,
  oracion: Oracion,
  privacidad: Privacidad,
  ajustes: Ajustes,
};

beforeEach(async () => {
  __resetContentCache();
  await AsyncStorage.clear();
});

it('Inicio muestra la portada, accesos rápidos y aviso sin conexión', async () => {
  await renderRouter(routes, { initialUrl: '/' });
  expect(await screen.findByText('Una iglesia para toda la familia')).toBeTruthy();
  expect(screen.getByLabelText('Oración: Envíanos tu petición')).toBeTruthy();
  expect(await screen.findByText(/Sin conexión/)).toBeTruthy();
});

it('los accesos rápidos navegan a la oración', async () => {
  await renderRouter(routes, { initialUrl: '/' });
  await fireEvent.press(await screen.findByLabelText('Oración: Envíanos tu petición'));
  expect(await screen.findByLabelText('Tu petición (obligatorio)')).toBeTruthy();
  expect(screen).toHavePathname('/oracion');
});

it.each([
  ['/horarios', 'Cultos y reuniones semanales'],
  ['/eventos', 'Calendario de eventos'],
  ['/predicas', 'La Palabra que transforma'],
  ['/quienes-somos', 'Una comunidad de fe en Juigalpa'],
  ['/ministerios', 'Hay un lugar para ti'],
  ['/celulas', 'La iglesia también se reúne en casa'],
  ['/contacto', 'Estamos para servirte'],
  ['/privacidad', 'Información que recopilamos'],
  ['/ajustes', 'Enviar estadísticas anónimas de uso'],
])('%s se muestra', async (url, text) => {
  await renderRouter(routes, { initialUrl: url });
  expect(await screen.findByText(text)).toBeTruthy();
});

it('el menú «Más» lleva a cada sección', async () => {
  await renderRouter(routes, { initialUrl: '/mas' });
  await fireEvent.press(await screen.findByLabelText('Células. Grupos de crecimiento en hogares'));
  expect(screen).toHavePathname('/celulas');
});

it('Prédicas sin contenido muestra 4 marcadores', async () => {
  await renderRouter(routes, { initialUrl: '/predicas' });
  expect(await screen.findAllByText('Contenido pendiente')).toHaveLength(4);
});
