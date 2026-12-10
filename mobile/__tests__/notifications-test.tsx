/** Notificaciones del salmo del día: permiso, registro del token, desactivación y apertura desde la notificación. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import * as Notifications from 'expo-notifications';
import { Alert, Platform } from 'react-native';
import RootLayout from '../src/app/_layout';
import { __resetContentCache } from '../src/hooks/useContent';
import {
  CHANNEL_ID, disablePush, enablePush, getPushStatus, notificationRoute, syncPushRegistration,
} from '../src/lib/notifications';
import { routes } from './helpers/routes';

const N = jest.requireMock('expo-notifications') as {
  __state: { status: string; canAskAgain: boolean; requestResult: string; token: string; last: unknown };
  __tap: (r: unknown) => void;
};
const TOKEN = 'ExponentPushToken[abc_123-XYZ]';
const ID = '6f1c1d7e-1234-4abc-9def-0123456789ab';

const setOS = (os: 'android' | 'ios') => Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
type Call = [string, RequestInit];
const fetchOk = () => {
  const fn = jest.fn((url: string) => Promise.resolve({ ok: true, status: 204, json: async () => (url.includes('daily_psalms') ? [] : {}) }));
  globalThis.fetch = fn as unknown as typeof fetch;
  return fn as unknown as jest.Mock<Promise<unknown>, Call>;
};
const rpcCalls = (fn: jest.Mock) => (fn.mock.calls as Call[]).filter(([u]) => u.includes('/rpc/'))
  .map(([u, init]) => [u.split('/rpc/')[1], JSON.parse(String(init.body))]);

beforeEach(async () => {
  jest.clearAllMocks();
  setOS('android');
  __resetContentCache();
  await AsyncStorage.clear();
});
afterAll(() => setOS('ios'));

describe('activar', () => {
  it('crea el canal, pide permiso y registra el token en Supabase', async () => {
    const f = fetchOk();
    expect(await getPushStatus()).toBe('disabled');
    expect(await enablePush()).toBe('enabled');
    expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith(CHANNEL_ID, expect.objectContaining({ name: 'Salmo del día' }));
    // El canal se crea antes de pedir el permiso (requisito de Android 13).
    expect((Notifications.setNotificationChannelAsync as jest.Mock).mock.invocationCallOrder[0])
      .toBeLessThan((Notifications.requestPermissionsAsync as jest.Mock).mock.invocationCallOrder[0]);
    expect(Notifications.getExpoPushTokenAsync).toHaveBeenCalledWith({ projectId: '0bfa3309-c463-4c31-a1db-61b470924b35' });
    expect(rpcCalls(f)).toEqual([['register_push_device', { p_token: TOKEN, p_platform: 'android' }]]);
    const [, init] = (f.mock.calls as Call[]).find(([u]) => u.includes('/rpc/'))!;
    expect((init.headers as Record<string, string>).apikey).toMatch(/^sb_publishable_/);
    expect(await getPushStatus()).toBe('enabled');
  });

  it('si la persona niega el permiso no registra nada', async () => {
    const f = fetchOk();
    N.__state.requestResult = 'denied';
    expect(await enablePush()).toBe('denied');
    expect(rpcCalls(f)).toEqual([]);
    expect(await getPushStatus()).toBe('disabled');
  });

  it('si Android ya no deja preguntar, no vuelve a pedir el permiso', async () => {
    N.__state.status = 'denied';
    N.__state.canAskAgain = false;
    expect(await enablePush()).toBe('denied');
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('sin conexión devuelve «error» y no queda activado', async () => {
    expect(await enablePush()).toBe('error');
    expect(await getPushStatus()).toBe('disabled');
  });

  it('rechaza un token con formato inesperado', async () => {
    const f = fetchOk();
    N.__state.token = 'javascript:alert(1)';
    expect(await enablePush()).toBe('error');
    expect(rpcCalls(f)).toEqual([]);
  });

  it('no se ofrece si la compilación no incluyó Firebase', async () => {
    const extra = jest.requireMock('expo-constants').default.expoConfig.extra;
    extra.pushEnabled = false;
    try {
      expect(await getPushStatus()).toBe('unsupported');
      expect(await enablePush()).toBe('unsupported');
    } finally {
      delete extra.pushEnabled;
    }
  });

  it('no está disponible fuera de Android', async () => {
    setOS('ios');
    expect(await getPushStatus()).toBe('unsupported');
    expect(await enablePush()).toBe('unsupported');
  });
});

describe('desactivar y sincronizar', () => {
  it('al desactivar borra el token del servidor', async () => {
    const f = fetchOk();
    await enablePush();
    await disablePush();
    expect(rpcCalls(f)).toEqual([
      ['register_push_device', { p_token: TOKEN, p_platform: 'android' }],
      ['unregister_push_device', { p_token: TOKEN }],
    ]);
    expect(await getPushStatus()).toBe('disabled');
  });

  it('al abrir la app no pide permisos si la persona no las activó', async () => {
    const f = fetchOk();
    await syncPushRegistration();
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(rpcCalls(f)).toEqual([]);
  });

  it('renueva el registro y reemplaza el token si cambió', async () => {
    const f = fetchOk();
    await enablePush();
    N.__state.token = 'ExponentPushToken[nuevo]';
    await syncPushRegistration();
    expect(rpcCalls(f).slice(1)).toEqual([
      ['register_push_device', { p_token: 'ExponentPushToken[nuevo]', p_platform: 'android' }],
      ['unregister_push_device', { p_token: TOKEN }],
    ]);
  });

  it('si el permiso se retiró en Android, el estado es «denied» y no se registra', async () => {
    const f = fetchOk();
    await enablePush();
    N.__state.status = 'denied';
    expect(await getPushStatus()).toBe('denied');
    await syncPushRegistration();
    expect(rpcCalls(f)).toHaveLength(1);
  });
});

describe('ruta de la notificación', () => {
  it.each([
    [{ url: `/salmo?id=${ID}` }, `/salmo?id=${ID}`],
    [{ url: '/salmo' }, '/salmo'],
    [{ url: 'https://malicioso.com' }, null],
    [{ url: '/salmo?id=1;drop' }, null],
    [{ url: '/ajustes' }, null],
    [{ url: 5 }, null],
    [null, null],
  ])('%j → %s', (data, expected) => {
    expect(notificationRoute(data)).toBe(expected);
  });
});

describe('en la app', () => {
  const psalm = { id: ID, date: '2020-01-05', reference: 'Salmo 23:1', text: 'Jehová es mi pastor; nada me faltará.', reflection: 'Dios cuida de ti cada día.' };
  const response = (url: string, id = 'n1') => ({ actionIdentifier: 'default', notification: { request: { identifier: id, content: { data: { url } } } } });

  it('tocar la notificación con la app cerrada abre el salmo', async () => {
    await AsyncStorage.setItem('lc-cache:v1:psalms', JSON.stringify({ at: 1, value: [psalm] }));
    N.__state.last = response(`/salmo?id=${ID}`);
    await renderRouter({ _layout: RootLayout, ...routes }, { initialUrl: '/' });
    await waitFor(() => expect(screen).toHavePathname('/salmo'));
    expect(await screen.findByText('Jehová es mi pastor; nada me faltará.')).toBeTruthy();
    expect(Notifications.clearLastNotificationResponse).toHaveBeenCalled();
  });

  it('tocar la notificación con la app abierta navega al salmo', async () => {
    await renderRouter({ _layout: RootLayout, ...routes }, { initialUrl: '/mas' });
    await screen.findByLabelText('Salmo del día. Un salmo y una reflexión cada día');
    N.__tap(response('/salmo', 'n2'));
    await waitFor(() => expect(screen).toHavePathname('/salmo'));
  });

  it('una notificación con un enlace ajeno no navega', async () => {
    N.__state.last = response('https://malicioso.com');
    await renderRouter({ _layout: RootLayout, ...routes }, { initialUrl: '/mas' });
    await screen.findByLabelText('Salmo del día. Un salmo y una reflexión cada día');
    // expo-router usa temporizadores simulados: se ejecuta cualquier navegación pendiente.
    await act(async () => { jest.runOnlyPendingTimers(); });
    expect(screen).toHavePathname('/mas');
  });

  it('el botón «Activar notificaciones» del salmo las activa y desaparece', async () => {
    const f = fetchOk();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await renderRouter(routes, { initialUrl: '/salmo' });
    await fireEvent.press(await screen.findByTestId('push-optin'));
    await waitFor(() => expect(screen.queryByTestId('push-optin')).toBeNull());
    expect(rpcCalls(f)).toHaveLength(1);
    expect(Alert.alert).toHaveBeenCalledWith('¡Listo!', expect.any(String));
  });

  it('el interruptor de Ajustes activa y desactiva', async () => {
    const f = fetchOk();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await renderRouter(routes, { initialUrl: '/ajustes' });
    const on = () => { const p = screen.getByTestId('push-switch').props; return p.on ?? p.value; };
    await screen.findByTestId('push-switch');
    expect(on()).toBe(false);
    await fireEvent(screen.getByTestId('push-switch'), 'valueChange', true);
    await waitFor(() => expect(on()).toBe(true));
    await fireEvent(screen.getByTestId('push-switch'), 'valueChange', false);
    await waitFor(() => expect(on()).toBe(false));
    expect(rpcCalls(f).map(([fn]) => fn)).toEqual(['register_push_device', 'unregister_push_device']);
  });

  it('con el permiso bloqueado ofrece abrir los ajustes de Android', async () => {
    fetchOk();
    N.__state.requestResult = 'denied';
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await renderRouter(routes, { initialUrl: '/salmo' });
    await fireEvent.press(await screen.findByTestId('push-optin'));
    await waitFor(() => expect(alert).toHaveBeenCalledWith('Notificaciones bloqueadas', expect.any(String), expect.any(Array)));
  });
});
