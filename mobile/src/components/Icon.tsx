import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import type { IconName as MinistryIcon } from '../lib/types';
import { colors } from '../lib/theme';

export type IoniconName = ComponentProps<typeof Ionicons>['name'];

/** Íconos de los ministerios (los mismos nombres que usa el panel). */
const MINISTRY: Record<MinistryIcon, IoniconName> = {
  flame: 'flame',
  book: 'book',
  sprout: 'leaf',
  heart: 'heart',
  megaphone: 'megaphone',
  music: 'musical-notes',
  hands: 'hand-left',
  monitor: 'desktop',
  users: 'people',
};

export const ministryIcon = (name?: string): IoniconName => MINISTRY[name as MinistryIcon] ?? 'people';

type Props = { name: IoniconName; size?: number; color?: string };

/** Íconos decorativos: ocultos para TalkBack (el texto vecino ya describe la acción). */
export function Icon({ name, size = 20, color = colors.gold }: Props) {
  return <Ionicons name={name} size={size} color={color} accessibilityElementsHidden importantForAccessibility="no" />;
}
