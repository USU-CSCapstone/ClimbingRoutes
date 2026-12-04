import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useClimb } from '@/data/queries';
import { useTheme } from '@/hooks/use-theme';
import { knownFirstAscent } from '@/ui/climb-details';
import { Button, disciplineText, Skeleton } from '@/ui/components';
import { AppText } from '@/ui/text';
import { GradePill, NumberBadge, RoundButton } from '@/ui/wall/parts';
import type { ShownRoute } from '@/ui/wall/types';

/** Cards are a fixed height so the camera can frame routes above them before they're laid out. */
export const CARD_HEIGHT = 172;

/**
 * The selected route: its type and the start of its description, with arrows to
 * the routes either side. More opens everything else OpenBeta has on it.
 */
export function RouteCard({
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
  return (
    <View style={[styles.card, { backgroundColor: theme.background, borderColor: theme.border }, style]}>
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
        <AppText type="small" color="textSecondary" numberOfLines={1} style={styles.position}>
          {`${index + 1} of ${total}`}
        </AppText>
        <Button
          label="Details"
          trailingIcon="chevron-forward"
          onPress={onMore}
          variant="secondary"
          size="small"
          accessibilityLabel={`Details of ${route.name}`}
        />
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
