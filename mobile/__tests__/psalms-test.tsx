/** Salmo del día: carga desde Supabase, pantalla, salmos anteriores e Inicio. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Share } from 'react-native';
import { __resetContentCache } from '../src/hooks/useContent';
import { loaders } from '../src/lib/content';
import { psalmShareText, visiblePsalms } from '../src/lib/psalms';
import type { Psalm } from '../src/lib/types';
import { nowInManagua } from '../src/lib/utils';
import { routes } from './helpers/routes';

const today = nowInManagua().iso;
const P = (id: string, date: string, reference: string): Psalm => ({
  id, date, reference, text: `Texto de ${reference}: alabad a Jehová.`, reflection: `Reflexión sobre ${reference}.`,
});
const list = [P('a', today, 'Salmo 23:1-3'), P('b', '2026-01-02', 'Salmo 91:1'), P('c', '2026-01-01', 'Salmo 1:1'), P('z', '2999-01-01', 'Salmo futuro')];

const cache = (value: Psalm[]) => AsyncStorage.setItem('lc-cache:v1:psalms', JSON.stringify({ at: 1, value }));

beforeEach(async () => {
  __resetContentCache();
  await AsyncStorage.clear();
});

it('consulta solo los salmos publicados, del más reciente al más antiguo', async () => {
  const fetcher = jest.fn(() => Promise.resolve({ ok: true, json: async () => list }));
  globalThis.fetch = fetcher as unknown as typeof fetch;
  await loaders.psalms();
  expect((fetcher.mock.calls[0] as unknown[])[0]).toMatch(/\/rest\/v1\/daily_psalms\?select=id,date,reference,text,reflection&published=eq\.true&order=date\.desc&limit=60$/);
});

it('si la tabla aún no existe (migración 008 pendiente) no hay salmos, sin marcar «sin conexión»', async () => {
  globalThis.fetch = jest.fn(() => Promise.resolve({ ok: false, status: 404, json: async () => ({}) })) as unknown as typeof fetch;
  await expect(loaders.psalms()).resolves.toEqual([]);
  globalThis.fetch = jest.fn(() => Promise.resolve({ ok: false, status: 500, json: async () => ({}) })) as unknown as typeof fetch;
  await expect(loaders.psalms()).rejects.toThrow('HTTP 500');
});

it('nunca muestra salmos con fecha futura y los ordena por fecha', () => {
  expect(visiblePsalms(list, today).map((p) => p.id)).toEqual(['a', 'b', 'c']);
});

it('el texto para compartir incluye la cita, el salmo y la reflexión', () => {
  expect(psalmShareText(list[0])).toBe('Salmo 23:1-3\n\nTexto de Salmo 23:1-3: alabad a Jehová.\n\nReflexión: Reflexión sobre Salmo 23:1-3.\n\n— Comunidad Evangélica La Cosecha');
});

it('la pantalla muestra el salmo de hoy, su reflexión y los anteriores', async () => {
  await cache(list);
  await renderRouter(routes, { initialUrl: '/salmo' });
  expect(await screen.findByText('Salmo 23:1-3')).toBeTruthy();
  expect(screen.getByText('Hoy')).toBeTruthy();
  expect(screen.getByText('Reflexión sobre Salmo 23:1-3.')).toBeTruthy();
  expect(screen.getByLabelText(/^Salmo 91:1, 2 de enero de 2026/)).toBeTruthy();
  expect(screen.queryByText('Salmo futuro')).toBeNull();
});

it('al tocar un salmo anterior se muestra arriba', async () => {
  await cache(list);
  await renderRouter(routes, { initialUrl: '/salmo' });
  await fireEvent.press(await screen.findByLabelText(/^Salmo 1:1, 1 de enero de 2026/));
  expect(await screen.findByText('Reflexión sobre Salmo 1:1.')).toBeTruthy();
  expect(screen.getByLabelText(/^Salmo 23:1-3, /)).toBeTruthy();
});

it('abre el salmo indicado por la notificación (?id=)', async () => {
  await cache(list);
  await renderRouter(routes, { initialUrl: '/salmo?id=b' });
  expect(await screen.findByText('Reflexión sobre Salmo 91:1.')).toBeTruthy();
});

it('sin salmos muestra un mensaje', async () => {
  await renderRouter(routes, { initialUrl: '/salmo' });
  expect(await screen.findByText('Aún no hay un salmo publicado.')).toBeTruthy();
});

it('el botón Compartir abre el menú de compartir de Android', async () => {
  const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });
  await cache(list);
  await renderRouter(routes, { initialUrl: '/salmo' });
  await fireEvent.press(await screen.findByLabelText('Compartir'));
  expect(share).toHaveBeenCalledWith({ message: psalmShareText(list[0]) });
});

it('Inicio muestra el salmo del día y lleva a la pantalla completa', async () => {
  await cache(list);
  await renderRouter(routes, { initialUrl: '/' });
  await fireEvent.press(await screen.findByLabelText('Salmo del día: Salmo 23:1-3'));
  await waitFor(() => expect(screen).toHavePathname('/salmo'));
  expect(await screen.findByText('Reflexión sobre Salmo 23:1-3.')).toBeTruthy();
});

it('«Más» incluye el salmo del día', async () => {
  await renderRouter(routes, { initialUrl: '/mas' });
  await fireEvent.press(await screen.findByLabelText('Salmo del día. Un salmo y una reflexión cada día'));
  expect(screen).toHavePathname('/salmo');
});
