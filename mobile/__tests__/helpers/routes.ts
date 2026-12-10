/** Todas las pantallas de la app, para renderRouter. */
import TabsLayout from '../../src/app/(tabs)/_layout';
import Home from '../../src/app/(tabs)/index';
import Horarios from '../../src/app/(tabs)/horarios';
import Eventos from '../../src/app/(tabs)/eventos';
import Predicas from '../../src/app/(tabs)/predicas';
import Mas from '../../src/app/(tabs)/mas';
import QuienesSomos from '../../src/app/quienes-somos';
import Ministerios from '../../src/app/ministerios';
import Celulas from '../../src/app/celulas';
import Contacto from '../../src/app/contacto';
import Oracion from '../../src/app/oracion';
import Privacidad from '../../src/app/privacidad';
import Terminos from '../../src/app/terminos';
import Ajustes from '../../src/app/ajustes';
import Salmo from '../../src/app/salmo';

export const routes = {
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
  terminos: Terminos,
  ajustes: Ajustes,
  salmo: Salmo,
};
