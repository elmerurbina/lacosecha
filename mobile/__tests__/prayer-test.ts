import AsyncStorage from '@react-native-async-storage/async-storage';
import { submitPrayer, validatePrayer, type PrayerInput } from '../src/lib/prayer';

const valid: PrayerInput = { name: 'Ana', contact: 'ana@correo.com', request: 'Oren por la salud de mi familia', isPrivate: true, consent: true };
const longAgo = Date.now() - 60_000;

beforeEach(async () => { await AsyncStorage.clear(); });

describe('validatePrayer', () => {
  it('acepta una petición válida', () => expect(validatePrayer(valid)).toEqual({}));
  it('exige al menos 10 caracteres', () => expect(validatePrayer({ ...valid, request: '  corta  ' }).request).toBeDefined());
  it('limita a 1500 caracteres', () => expect(validatePrayer({ ...valid, request: 'a'.repeat(1501) }).request).toMatch(/1500/));
  it('el contacto es opcional pero, si se escribe, debe ser correo o teléfono', () => {
    expect(validatePrayer({ ...valid, contact: '' })).toEqual({});
    expect(validatePrayer({ ...valid, contact: '+505 5789 3565' })).toEqual({});
    expect(validatePrayer({ ...valid, contact: 'hola' }).contact).toBeDefined();
  });
  it('exige el consentimiento', () => expect(validatePrayer({ ...valid, consent: false }).consent).toBeDefined());
});

describe('submitPrayer', () => {
  it('envía a Supabase solo los campos permitidos', async () => {
    const fetcher = jest.fn().mockResolvedValue({ ok: true, status: 201 });
    await expect(submitPrayer({ ...valid, name: '  Ana  ', contact: '' }, longAgo, fetcher as unknown as typeof fetch)).resolves.toBe('ok');
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toMatch(/\/rest\/v1\/prayer_requests$/);
    expect(init.method).toBe('POST');
    expect(init.headers.Prefer).toBe('return=minimal');
    expect(JSON.parse(init.body)).toEqual({ name: 'Ana', contact: null, request: valid.request, is_private: true, consent: true });
  });

  it('envíos instantáneos reciben un éxito silencioso sin tocar la red', async () => {
    const fetcher = jest.fn();
    await expect(submitPrayer(valid, Date.now(), fetcher as unknown as typeof fetch)).resolves.toBe('ok');
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('máximo 3 envíos por hora desde el dispositivo', async () => {
    const fetcher = jest.fn().mockResolvedValue({ ok: true, status: 201 });
    for (let i = 0; i < 3; i++) await submitPrayer(valid, longAgo, fetcher as unknown as typeof fetch);
    await expect(submitPrayer(valid, longAgo, fetcher as unknown as typeof fetch)).resolves.toBe('local-limit');
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it('distingue el límite del servidor y los errores de red', async () => {
    await expect(submitPrayer(valid, longAgo, jest.fn().mockResolvedValue({ ok: false, status: 429 }) as unknown as typeof fetch)).resolves.toBe('rate-limited');
    await expect(submitPrayer(valid, longAgo, jest.fn().mockResolvedValue({ ok: false, status: 500 }) as unknown as typeof fetch)).resolves.toBe('network');
    await expect(submitPrayer(valid, longAgo, jest.fn().mockRejectedValue(new Error('x')) as unknown as typeof fetch)).resolves.toBe('network');
  });
});
