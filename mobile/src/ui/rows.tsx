import Ionicons from '@expo/vector-icons/Ionicons';
import type { Href } from 'expo-router';

import { Difficulty } from '@/constants/theme';
import type { Uuid } from '@/core/types';
import { usePublishedWalls } from '@/data/models';
import { useTheme } from '@/hooks/use-theme';
import { climbCount, GradePill, IconTile, LinkRow } from '@/ui/components';
import { Thumbnail } from '@/ui/guide/media';
import { FEATURED_WALL } from '@/ui/home/featured-wall';
import { NumberBadge } from '@/ui/wall/parts';
import type { ShownRoute } from '@/ui/wall/types';

/**
 * An area or wall in a list. Its tile says which it is: a map for an area, a
 * flag for a wall, and a dark cube for a wall with a 3D model. The line under
 * the name is the same for both: how many routes, then anything else.
 */
export function PlaceRow({
  uuid,
  name,
  totalClimbs,
  isLeaf,
  detail,
  thumbnail,
  href,
  onPress,
}: {
  uuid: Uuid;
  name: string;
  totalClimbs: number;
  isLeaf: boolean;
  /** Added to the line under the name, like where it is. */
  detail?: string;
  thumbnail?: boolean;
  href?: Href;
  onPress?: () => void;
}) {
  const hasModel = usePublishedWalls().data?.has(uuid) ?? false;
  const wall = isLeaf || hasModel;
  const subtitle = [climbCount(totalClimbs), hasModel && thumbnail ? '3D' : null, detail].filter(Boolean).join(' · ');
  return (
    <LinkRow
      href={href}
      onPress={onPress}
      leading={wall && (thumbnail || uuid === FEATURED_WALL.uuid) ? <Thumbnail uuid={uuid} /> : <IconTile icon={hasModel ? 'cube' : wall ? 'flag-outline' : 'map-outline'} tone={hasModel ? 'model' : 'plain'} />}
      title={name}
      subtitle={subtitle}
      // The tile's picture, in words.
      accessibilityLabel={[name, wall ? 'wall' : 'area', subtitle, hasModel ? 'has a 3D model' : null].filter(Boolean).join(', ')}
    />
  );
}

/**
 * A route on its wall: its number from the left, filled in its line's color
 * once drawn in 3D, a tick and a bookmark if the signed-in climber has done or
 * saved it, and its grade. `chevron` says what tapping it does: forward opens
 * the route's page, down and up open and close more about it in place.
 */
export function WallRouteRow({
  route,
  linesKnown,
  subtitle,
  href,
  onPress,
  selected,
  chevron = 'forward',
  climbed,
  saved,
  divider,
}: {
  route: ShownRoute;
  linesKnown: boolean;
  subtitle: string;
  href?: Href;
  onPress?: () => void;
  selected?: boolean;
  chevron?: 'forward' | 'down' | 'up' | 'none';
  climbed?: boolean;
  saved?: boolean;
  divider?: boolean;
}) {
  const theme = useTheme();
  return (
    <LinkRow
      href={href}
      onPress={onPress}
      selected={selected}
      // Faded rather than hidden, so a route outside the filters keeps its place and number.
      dimmed={route.dimmed && !selected}
      leading={<NumberBadge route={route} linesKnown={linesKnown} size={32} />}
      title={route.name}
      subtitle={subtitle}
      trailing={
        <>
          {climbed ? <Ionicons name="checkmark-circle" size={20} color={Difficulty[0].mark} /> : null}
          {saved ? <Ionicons name="bookmark" size={18} color={theme.accent} /> : null}
          <GradePill grade={route.grade} />
        </>
      }
      chevron={chevron}
      divider={divider}
      accessibilityLabel={[`${route.number}. ${route.name}`, route.grade?.text ?? 'no grade', subtitle, climbed && 'climbed', saved && 'saved']
        .filter(Boolean)
        .join(', ')}
    />
  );
}
