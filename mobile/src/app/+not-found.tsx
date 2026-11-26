import { router } from 'expo-router';
import { Screen } from '../components/Screen';
import { Body, Button, Title } from '../components/ui';

export default function NotFound() {
  return (
    <Screen>
      <Title>Página no encontrada</Title>
      <Body muted style={{ marginVertical: 12 }}>La sección que buscas no existe o fue movida.</Body>
      <Button label="Volver al inicio" icon="home" onPress={() => router.replace('/')} />
    </Screen>
  );
}
