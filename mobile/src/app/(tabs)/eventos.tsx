/** Eventos y noticias (equivale a src/pages/eventos.astro). */
import { View } from 'react-native';
import { EventCalendar } from '../../components/EventCalendar';
import { AnnouncementList, Gallery } from '../../components/Lists';
import { Screen } from '../../components/Screen';
import { SectionHeading } from '../../components/ui';
import { refreshAll, useContent } from '../../hooks/useContent';

export default function Eventos() {
  const events = useContent('events');
  const { data: schedules } = useContent('schedules');
  const { data: announcements } = useContent('announcements');
  const { data: gallery } = useContent('gallery');

  return (
    <Screen offline={events.offline} onRefresh={() => refreshAll(['events', 'schedules', 'announcements', 'gallery'])}>
      <SectionHeading eyebrow="Calendario" title="Calendario de eventos" lead="Navega por mes, semana o día. Selecciona una fecha para ver sus actividades." />
      <EventCalendar events={events.data} schedules={schedules} />

      <View style={{ marginTop: 36 }}>
        <SectionHeading eyebrow="Anuncios" title="Comunicados" />
        <AnnouncementList items={announcements} />
      </View>

      <View style={{ marginTop: 36 }}>
        <SectionHeading eyebrow="Galería" title="Publicaciones y fotografías" />
        <Gallery items={gallery} initial={6} />
      </View>
    </Screen>
  );
}
