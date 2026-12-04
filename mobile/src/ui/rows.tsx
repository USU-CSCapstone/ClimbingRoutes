import type { Href } from 'expo-router';

import type { Uuid } from '@/core/types';
import { usePublishedWalls } from '@/data/models';
import { climbCount, GradePill, IconTile, LinkRow } from '@/ui/components';
import { NumberBadge } from '@/ui/wall/parts';
import type { ShownRoute } from '@/ui/wall/types';

/** An area or wall in a list, with a tile that says which: a dark cube for walls with a 3D model. */
export function PlaceRow({
  uuid,
  name,
  totalClimbs,
  isLeaf,
  detail,
  href,
  onPress,
}: {
  uuid: Uuid;
  name: string;
  totalClimbs: number;
  isLeaf: boolean;
  /** Added to the line under the name, like where it is. */
  detail?: string;
  href?: Href;
  onPress?: () => void;
}) {
  const hasModel = usePublishedWalls().data?.has(uuid) ?? false;
  const wall = isLeaf || hasModel;
  const subtitle = [wall ? 'Wall' : null, climbCount(totalClimbs), detail].filter(Boolean).join(' · ');
  return (
    <LinkRow
      href={href}
      onPress={onPress}
      leading={<IconTile icon={hasModel ? 'cube' : wall ? 'flag-outline' : 'map-outline'} tone={hasModel ? 'model' : 'plain'} />}
      title={name}
      subtitle={subtitle}
      accessibilityLabel={[name, subtitle, hasModel ? 'has a 3D model' : null].filter(Boolean).join(', ')}
    />
  );
}

/** A route on its wall: its number from the left, filled in its line's color once drawn in 3D, and its grade. */
export function WallRouteRow({
  route,
  linesKnown,
  subtitle,
  href,
  onPress,
  selected,
}: {
  route: ShownRoute;
  linesKnown: boolean;
  subtitle: string;
  href?: Href;
  onPress?: () => void;
  selected?: boolean;
}) {
  return (
    <LinkRow
      href={href}
      onPress={onPress}
      selected={selected}
      dimmed={route.dimmed}
      leading={<NumberBadge route={route} linesKnown={linesKnown} size={32} />}
      title={route.name}
      subtitle={subtitle}
      trailing={<GradePill grade={route.grade} />}
      chevron={false}
      accessibilityLabel={[`${route.number}. ${route.name}`, route.grade?.text ?? 'no grade', subtitle].filter(Boolean).join(', ')}
    />
  );
}
