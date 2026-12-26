import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { CloseButton } from '@/ui/components';
import { AppText } from '@/ui/text';
import { GradePill, NumberBadge } from '@/ui/wall/parts';
import { RouteOpen } from '@/ui/wall/route-open';
import type { ShownRoute, WallInfo } from '@/ui/wall/types';

/** Cards are a fixed height so the camera can frame routes above them before they're laid out. */
export const CARD_HEIGHT = 208;

/**
 * The picked route while the 3D model has a phone's whole screen: its name and
 * grade, then the same as under its row in the list. The cards swipe, so there
 * are no arrows to the routes either side.
 */
export function RouteCard({
  wall,
  route,
  index,
  total,
  linesKnown,
  active = true,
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
  onClose: () => void;
  onMore: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  const status = route.line ? 'drawn in 3D' : linesKnown ? 'not drawn yet' : null;
  return (
    <View
      // The number badge shows where the route is on the wall; this says it, and whether it's drawn, to screen readers.
      accessibilityLabel={[`Route ${index + 1} of ${total}`, status].filter(Boolean).join(', ')}
      style={[styles.card, { backgroundColor: theme.background, borderColor: theme.border }, style]}>
      <View style={styles.top}>
        <NumberBadge route={route} linesKnown={linesKnown} size={34} />
        <AppText type="heading" numberOfLines={1} style={styles.name}>
          {route.name}
        </AppText>
        <GradePill grade={route.grade} />
        <CloseButton label="Close route" onPress={onClose} />
      </View>
      <RouteOpen wall={wall} route={route} onDetails={onMore} inCard linesKnown={linesKnown} active={active} style={styles.body} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    height: CARD_HEIGHT,
    padding: Spacing.two,
    paddingLeft: Spacing.three,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  name: { flex: 1 },
  // The words take what room there is, and the buttons stay along the card's foot.
  body: { flex: 1, gap: Spacing.one, justifyContent: 'space-between', paddingHorizontal: 0, paddingBottom: 0, paddingTop: Spacing.one },
});
