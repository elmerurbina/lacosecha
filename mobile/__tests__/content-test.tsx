import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';
import { __resetContentCache, useContent } from '../src/hooks/useContent';
import { fallbacks, loaders, mergeSiteInfo, request } from '../src/lib/content';

const ok = (body: unknown) => Promise.resolve({ ok: true, status: 200, json: async () => body } as Response);

beforeEach(async () => {
  __resetContentCache();
  await AsyncStorage.clear();
});

describe('content', () => {
  it('consulta PostgREST con la clave pública', async () => {
    const fetcher = jest.fn(() => ok([{ id: 1 }]));
    await request('events', 'select=id', fetcher as unknown as typeof fetch);
    const [url, init] = (fetcher.mock.calls[0] as unknown) as [string, RequestInit & { headers: Record<string, string> }];
    expect(url).toMatch(/\/rest\/v1\/events\?select=id$/);
    expect(init.headers.apikey).toBeTruthy();
    expect(init.headers.Authorization).toBe(`Bearer ${init.headers.apikey}`);
  });

  it('lanza error con respuestas no exitosas', async () => {
    const fetcher = jest.fn(() => Promise.resolve({ ok: false, status: 500 } as Response));
    await expect(request('events', 'x', fetcher as unknown as typeof fetch)).rejects.toThrow('HTTP 500');
  });

  it('los ajustes vacíos no borran los datos de respaldo', () => {
    const info = mergeSiteInfo({ phone: '', email: 'nuevo@correo.com', social: { facebook: 'https://facebook.com/x' } as never });
    expect(info.phone).toBe(fallbacks.site.phone);
    expect(info.email).toBe('nuevo@correo.com');
    expect(info.social.instagram).toBe(fallbacks.site.social.instagram);
  });

  it('el contacto de respaldo lleva el nombre de quien atiende', () => {
    expect(fallbacks.site).toMatchObject({ phone: '+505 5789 3565', phoneContact: 'Mackferson Sequeira', whatsapp: '50557893565', email: 'amor.fe.y.familia@gmail.com', emailContact: 'Fátima González' });
  });

  it('un número o correo distinto del panel no hereda el nombre de respaldo', () => {
    const info = mergeSiteInfo({ phone: '+505 1111 2222', email: 'otro@correo.com' });
    expect(info.phoneContact).toBeUndefined();
    expect(info.emailContact).toBeUndefined();
    expect(mergeSiteInfo({ phone: '+505 1111 2222', phoneContact: 'Ana' }).phoneContact).toBe('Ana');
    expect(mergeSiteInfo({}).phoneContact).toBe('Mackferson Sequeira');
  });

  it('recorta la hora y resuelve imágenes relativas', async () => {
    globalThis.fetch = jest.fn(() => ok([{ id: 'e', title: 'T', date: '2026-01-01', time: '18:30:00', image: '/images/a.jpg' }])) as unknown as typeof fetch;
    const [e] = await loaders.events();
    expect(e.time).toBe('18:30');
    expect(e.image).toBe('https://comunidadlacosecha.com/images/a.jpg');
  });

  it('las imágenes de respaldo apuntan al dominio del sitio', () => {
    expect(fallbacks.site.heroImage).toMatch(/^https:\/\/comunidadlacosecha\.com\//);
  });
});

function Probe() {
  const { data, offline, loading } = useContent('schedules');
  return <Text testID="probe">{`${loading ? 'loading' : 'done'}|${offline ? 'offline' : 'online'}|${data.map((s) => s.title).join(',')}`}</Text>;
}

describe('useContent', () => {
  it('muestra el respaldo al instante y luego los datos de Supabase', async () => {
    globalThis.fetch = jest.fn(() => ok([{ id: 'x', title: 'Vigilia', day: 5, time: '20:00:00' }])) as unknown as typeof fetch;
    await render(<Probe />);
    await waitFor(() => expect(screen.getByTestId('probe').props.children).toBe('done|online|Vigilia'));
    // Se guarda en el dispositivo para usarse sin conexión.
    expect(await AsyncStorage.getItem('lc-cache:v1:schedules')).toContain('Vigilia');
  });

  it('sin conexión usa la copia guardada y avisa', async () => {
    await AsyncStorage.setItem('lc-cache:v1:schedules', JSON.stringify({ at: 1, value: [{ id: 'g', title: 'Guardado', day: 1, time: '10:00' }] }));
    await render(<Probe />);
    await waitFor(() => expect(screen.getByTestId('probe').props.children).toBe('done|offline|Guardado'));
  });

  it('sin conexión ni copia, mantiene los datos de respaldo', async () => {
    await render(<Probe />);
    await waitFor(() => expect(screen.getByTestId('probe').props.children).toMatch(/^done\|offline\|Culto principal/));
    await act(async () => {});
  });
});

describe('sermonVideoLinks', () => {
  it('usa los enlaces resueltos por el sitio y descarta los que no son de Facebook', async () => {
    const { sermonVideoLinks } = jest.requireActual('../src/lib/content');
    const fetcher = jest.fn(() => ok({ a: 'https://www.facebook.com/watch/?v=123456789', b: 'https://evil.com/x', c: 5 }));
    await expect(sermonVideoLinks(fetcher)).resolves.toEqual({ a: 'https://www.facebook.com/watch/?v=123456789' });
    expect(fetcher).toHaveBeenCalledWith('https://comunidadlacosecha.com/api/sermon-videos.json', expect.anything());
  });
  it('sin el endpoint devuelve un objeto vacío', async () => {
    const { sermonVideoLinks } = jest.requireActual('../src/lib/content');
    await expect(sermonVideoLinks(jest.fn(() => Promise.reject(new Error('x'))))).resolves.toEqual({});
  });
  it('las prédicas usan el enlace resuelto cuando existe', async () => {
    globalThis.fetch = jest.fn((url: string) =>
      url.includes('/api/sermon-videos.json')
        ? ok({ s1: 'https://www.facebook.com/lacosecha/videos/5555555555/' })
        : ok([{ id: 's1', title: 'T', date: '2026-01-01', facebookUrl: 'https://www.facebook.com/share/v/abc/' }]),
    ) as unknown as typeof fetch;
    const [s] = await loaders.sermons();
    expect(s.facebookUrl).toBe('https://www.facebook.com/lacosecha/videos/5555555555/');
  });
});
