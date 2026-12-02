import { Pressable, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useClimb } from '@/data/queries';
import { useTheme } from '@/hooks/use-theme';
import { disciplineText } from '@/ui/components';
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
  const status = route.line ? 'Drawn in 3D' : linesKnown ? 'Not drawn yet' : null;
  const type = disciplineText(route.disciplines);
  const description = climb.data?.description?.replace(/\s+/g, ' ').trim();
  // OpenBeta stores a missing first ascent as "unknown".
  const fa = route.fa && route.fa.toLowerCase() !== 'unknown' ? route.fa : null;
  const preview =
    description ||
    (climb.isPending && active ? 'Loading description…' : fa ? `First ascent: ${fa}` : 'No description yet');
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
      <AppText type="small" color="textSecondary" numberOfLines={3}>
        {type ? <AppText type="small" style={styles.type}>{`${type}${preview ? ' · ' : ''}`}</AppText> : null}
        {preview ?? ''}
      </AppText>
      <View style={styles.bottom}>
        <AppText type="small" color="textSecondary" numberOfLines={1} style={styles.position}>
          {[`${index + 1} of ${total}`, status].filter(Boolean).join(' · ')}
        </AppText>
        <Pressable
          role="button"
          accessibilityLabel={`More about ${route.name}`}
          onPress={onMore}
          hitSlop={6}
          style={({ pressed }) => [styles.more, { borderColor: theme.border }, pressed && styles.pressed]}>
          <AppText type="small" style={styles.moreText}>
            More
          </AppText>
        </Pressable>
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
  bottom: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  position: { flex: 1 },
  more: {
    height: 38,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: 19,
    borderWidth: StyleSheet.hairlineWidth,
  },
  moreText: { fontWeight: '700' },
  pressed: { opacity: 0.6 },
});
