import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Linking } from 'react-native';
import { EventCalendar } from '../src/components/EventCalendar';
import { ContactLinks, Gallery, sortAnnouncements } from '../src/components/Lists';
import { MinistryCard } from '../src/components/MinistryCard';
import { PrayerForm } from '../src/components/PrayerForm';
import { SermonCard } from '../src/components/SermonCard';
import { WeekSchedule } from '../src/components/WeekSchedule';
import { __resetContentCache } from '../src/hooks/useContent';
import { cellGroups, ministries, schedules, siteInfo } from '../src/lib/seed';
import { CellCard } from '../src/components/CellCard';

beforeEach(async () => {
  __resetContentCache();
  await AsyncStorage.clear();
  jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
});
afterEach(() => jest.restoreAllMocks());

describe('WeekSchedule', () => {
  it('muestra las reuniones y abre la ficha con Google Calendar', async () => {
    await render(<WeekSchedule items={schedules} note="Oración: de lunes a viernes" address="Juigalpa" />);
    expect(screen.getByText('Culto principal')).toBeTruthy();
    expect(screen.getByText('Oración: de lunes a viernes')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Culto principal, Domingo a las 5:30 PM'));
    await fireEvent.press(await screen.findByLabelText('Agregar a Google Calendar'));
    await waitFor(() => expect(Linking.openURL).toHaveBeenCalledWith(expect.stringMatching(/^https:\/\/calendar\.google\.com\/calendar\/render\?/)));
  });

  it('sin horarios muestra un mensaje', async () => {
    await render(<WeekSchedule items={[]} address="x" />);
    expect(screen.getByText('Pronto publicaremos nuestros horarios.')).toBeTruthy();
  });
});

describe('EventCalendar', () => {
  const events = [{ id: 'e1', title: 'Vigilia especial', date: '2026-01-16', time: '19:00' }];

  it('cambia entre mes, semana y día', async () => {
    await render(<EventCalendar events={events} schedules={schedules} initialDate="2026-01-07" />);
    expect(screen.getByText('Enero 2026')).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Semana' }));
    expect(screen.getByText('4 – 10 de enero 2026')).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: 'Día' }));
    expect(screen.getByText('Miércoles, 7 de enero 2026')).toBeTruthy();
    expect(screen.getByText('Culto de entre semana')).toBeTruthy();
  });

  it('navega por periodos y abre el día al tocar una fecha', async () => {
    await render(<EventCalendar events={events} schedules={[]} initialDate="2026-01-07" />);
    await fireEvent.press(screen.getByLabelText('Periodo siguiente'));
    expect(screen.getByText('Febrero 2026')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Ir a hoy'));
    await fireEvent.press(screen.getByLabelText('16 de enero: 1 actividad(es)'));
    expect(screen.getByText('Vigilia especial')).toBeTruthy();
    expect(screen.getByLabelText('Agregar a Google Calendar')).toBeTruthy();
  });

  it('avisa cuando no hay eventos y respeta el interruptor', async () => {
    await render(<EventCalendar events={[]} schedules={schedules} initialDate="2026-01-07" />);
    expect(screen.getByText(/Aún no se han agregado eventos para este período\. Se muestran los cultos/)).toBeTruthy();
    await fireEvent(screen.getByLabelText('Mostrar cultos y reuniones semanales'), 'valueChange', false);
    expect(screen.getByText('Aún no se han agregado eventos para este período.')).toBeTruthy();
  });
});

describe('PrayerForm', () => {
  it('muestra los errores de validación', async () => {
    await renderRouter({ index: () => <PrayerForm />, privacidad: () => null });
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar petición' }));
    expect(await screen.findByText('Por favor escribe tu petición (mínimo 10 caracteres).')).toBeTruthy();
    expect(screen.getByText('Debes aceptar el uso de la información para enviar tu petición.')).toBeTruthy();
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('envía una petición válida', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({ ok: true, status: 201 }) as unknown as typeof fetch;
    await renderRouter({ index: () => <PrayerForm openedAt={Date.now() - 60_000} />, privacidad: () => null });
    await fireEvent.changeText(screen.getByLabelText('Tu petición (obligatorio)'), 'Oren por mi familia, por favor');
    await fireEvent.press(screen.getByRole('checkbox'));
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar petición' }));
    expect(await screen.findByText(/Tu petición fue recibida/)).toBeTruthy();
    expect(globalThis.fetch).toHaveBeenCalledWith(expect.stringMatching(/prayer_requests$/), expect.objectContaining({ method: 'POST' }));
  });
});

describe('Listas y tarjetas', () => {
  it('ContactLinks abre WhatsApp', async () => {
    await render(<ContactLinks site={siteInfo} />);
    await fireEvent.press(screen.getByLabelText(/^WhatsApp:/));
    await waitFor(() => expect(Linking.openURL).toHaveBeenCalledWith(expect.stringMatching(/^https:\/\/wa\.me\//)));
  });

  it('MinistryCard se despliega con actividades y líderes', async () => {
    await render(<MinistryCard ministry={ministries[0]} />);
    expect(screen.queryByText('Líderes')).toBeNull();
    await fireEvent.press(screen.getByLabelText('Ver más de Generación de Fuego'));
    expect(screen.getByText('Líderes')).toBeTruthy();
    expect(screen.getByText('Actividades')).toBeTruthy();
  });

  it('CellCard muestra mapa y «Cómo llegar»', async () => {
    await render(<CellCard cell={cellGroups[0]} />);
    expect(screen.getByTestId('webview').props.accessibilityHint).toContain('output=embed');
    await fireEvent.press(screen.getByLabelText('Cómo llegar'));
    await waitFor(() => expect(Linking.openURL).toHaveBeenCalledWith(expect.stringContaining('/maps/dir/')));
  });

  it('Gallery muestra 6 y luego todas', async () => {
    const items = Array.from({ length: 8 }, (_, i) => ({ id: String(i), title: `Foto ${i}`, image: `https://x.com/${i}.jpg` }));
    await render(<Gallery items={items} />);
    expect(screen.queryByText('Foto 7')).toBeNull();
    await fireEvent.press(screen.getByLabelText('Ver más fotografías'));
    expect(screen.getByText('Foto 7')).toBeTruthy();
  });

  it('los anuncios destacados van primero', () => {
    const list = sortAnnouncements([
      { id: 'a', title: 'A', body: '', date: '2026-02-01' },
      { id: 'b', title: 'B', body: '', date: '2026-01-01', featured: true },
    ]);
    expect(list[0].id).toBe('b');
  });

  it('SermonCard: video MP4 se carga solo al reproducir', async () => {
    await render(<SermonCard sermon={{ id: 's', title: 'Fe', date: '2026-01-04', videoUrl: 'https://x.com/v.mp4' }} />);
    expect(screen.queryByTestId('video-view')).toBeNull();
    await fireEvent.press(screen.getByLabelText('Reproducir: Fe'));
    expect(screen.getByTestId('video-view')).toBeTruthy();
  });

  it('SermonCard: sin contenido muestra «Contenido pendiente»', async () => {
    await render(<SermonCard />);
    expect(screen.getByText('Contenido pendiente')).toBeTruthy();
  });
});
