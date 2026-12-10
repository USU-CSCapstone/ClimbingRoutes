import { useState } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useClimb } from '@/data/queries';
import { useTheme } from '@/hooks/use-theme';
import { Button, disciplineText, Skeleton } from '@/ui/components';
import { AppText } from '@/ui/text';
import { RouteActions } from '@/ui/wall/route-actions';
import type { ShownRoute, WallInfo } from '@/ui/wall/types';

/** Keeps "Climbed Nov 14" spelled out only when it fits beside the bookmark and Details; narrower, the button shows just the day. */
const ROOMY = 340;

/**
 * What the wall page shows about a picked route: the start of its description,
 * the bookmark and "Climbed it" for the signed-in climber, and Details, which
 * opens everything else OpenBeta has on it. It opens under the route's row in
 * the list, and is the body of its card when the model has the whole screen.
 */
export function RouteOpen({
  wall,
  route,
  onDetails,
  inCard,
  active = true,
  style,
}: {
  wall: WallInfo;
  route: ShownRoute;
  onDetails: () => void;
  /**
   * In a card of its own rather than under the route's row. It then starts with the route's type, like
   * "Sport", which the row would have said, and Details is gray, to show on the card.
   */
  inCard?: boolean;
  /** Whether to load the description yet. A strip of cards only loads the one in view. */
  active?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  const climb = useClimb(route.uuid, active);
  const description = climb.data?.description?.replace(/\s+/g, ' ').trim();
  const type = inCard ? disciplineText(route.disciplines) : '';
  const [width, setWidth] = useState(0);
  // Under an open row the placeholder lines are a shade darker, or they wouldn't show on its gray.
  const line = inCard ? null : { backgroundColor: theme.border };
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[styles.open, style]}>
      {climb.isPending && active ? (
        <View accessibilityLabel="Loading" style={styles.loading}>
          <Skeleton width="92%" height={13} style={line} />
          <Skeleton width="64%" height={13} style={line} />
        </View>
      ) : (
        <AppText type="small" color="textSecondary" numberOfLines={3}>
          {type ? <AppText type="small" style={styles.type}>{`${type} · `}</AppText> : null}
          {description || 'OpenBeta has no description of this route yet.'}
        </AppText>
      )}
      <View style={styles.actions}>
        <RouteActions wall={wall} route={route} roomy={width >= ROOMY} />
        <View style={styles.flex} />
        <Button
          label="Details"
          trailingIcon="chevron-forward"
          onPress={onDetails}
          variant={inCard ? 'secondary' : 'onCard'}
          size="small"
          accessibilityLabel={`Details of ${route.name}`}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  open: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.three - Spacing.one, gap: Spacing.three - Spacing.one },
  type: { fontWeight: '700' },
  loading: { gap: Spacing.two, paddingVertical: Spacing.one },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
});
