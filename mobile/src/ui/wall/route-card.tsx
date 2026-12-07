import { useState } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useClimb } from '@/data/queries';
import { useTheme } from '@/hooks/use-theme';
import { knownFirstAscent } from '@/ui/climb-details';
import { disciplineText, Skeleton } from '@/ui/components';
import { AppText } from '@/ui/text';
import { GradePill, NumberBadge, RoundButton } from '@/ui/wall/parts';
import { RouteActions } from '@/ui/wall/route-actions';
import type { ShownRoute, WallInfo } from '@/ui/wall/types';

/** Cards are a fixed height so the camera can frame routes above them before they're laid out. */
export const CARD_HEIGHT = 172;

/**
 * Keeps "Climbed Nov 14" spelled out only when it fits beside the bookmark, the
 * Details button and the arrows; narrower, the button shows just the day.
 */
const ROOMY = 372;

/**
 * The selected route: its type and the start of its description, a bookmark and
 * "Climbed it" for the signed-in climber, and arrows to the routes either side.
 * Details opens everything else OpenBeta has on it.
 */
export function RouteCard({
  wall,
  route,
  index,
  total,
  linesKnown,
  active = true,
  onPrevious,
  onNext,
  onClose,
  onMore,
  style,
}: {
  wall: WallInfo;
  route: ShownRoute;
  index: number;
  total: number;
  /** False until the route lines file has loaded, so "not drawn" isn't claimed early. */
  linesKnown: boolean;
  /** Only the card in view loads its description, not every card in the strip. */
  active?: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onClose: () => void;
  onMore: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  const climb = useClimb(route.uuid, active);
  const type = disciplineText(route.disciplines);
  const description = climb.data?.description?.replace(/\s+/g, ' ').trim();
  const fa = knownFirstAscent(route.fa);
  // While the description loads, gray lines stand in for it rather than words.
  const loading = climb.isPending && active;
  const preview = description || (fa ? `First ascent: ${fa}` : 'No description yet');
  const status = route.line ? 'drawn in 3D' : linesKnown ? 'not drawn yet' : null;
  const [width, setWidth] = useState(0);
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[styles.card, { backgroundColor: theme.background, borderColor: theme.border }, style]}>
      <View style={styles.top}>
        <NumberBadge route={route} linesKnown={linesKnown} size={34} />
        <AppText type="heading" numberOfLines={1} style={styles.name}>
          {route.name}
        </AppText>
        <GradePill grade={route.grade} large />
        <RoundButton icon="close" label="Close route" onPress={onClose} size={34} />
      </View>
      {loading ? (
        <View accessibilityLabel="Loading" style={styles.loading}>
          <Skeleton width="88%" height={13} />
          <Skeleton width="64%" height={13} />
        </View>
      ) : (
        <AppText type="small" color="textSecondary" numberOfLines={3}>
          {type ? <AppText type="small" style={styles.type}>{`${type} · `}</AppText> : null}
          {preview}
        </AppText>
      )}
      <View style={styles.bottom}>
        <RouteActions wall={wall} route={route} roomy={width >= ROOMY} />
        {/* The number badge shows where the route is on the wall; this says it, and whether it's drawn, to screen readers. */}
        <View accessible accessibilityLabel={[`Route ${index + 1} of ${total}`, status].filter(Boolean).join(', ')} style={styles.position} />
        <RoundButton icon="information" label={`Details of ${route.name}`} onPress={onMore} size={38} />
        <RoundButton
          icon="chevron-back"
          label="Route to the left"
          disabled={index === 0}
          onPress={onPrevious}
          size={38}
        />
        <RoundButton
          icon="chevron-forward"
          label="Route to the right"
          disabled={index === total - 1}
          onPress={onNext}
          size={38}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    height: CARD_HEIGHT,
    padding: Spacing.three - Spacing.one,
    paddingLeft: Spacing.three,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'space-between',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two + Spacing.half },
  name: { flex: 1 },
  type: { fontWeight: '700' },
  loading: { gap: Spacing.two, paddingVertical: Spacing.one },
  bottom: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  position: { flex: 1 },
});
