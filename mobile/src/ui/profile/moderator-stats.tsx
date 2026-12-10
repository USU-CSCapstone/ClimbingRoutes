import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useModeratorStats } from '@/data/review';
import { useTheme } from '@/hooks/use-theme';
import { Display } from '@/ui/home/kit';
import { GUTTER, type IconName } from '@/ui/profile/kit';
import { AppText } from '@/ui/text';

/** A tile's width on a wide page. On a phone the two share the width instead. */
const WIDE_TILE = 220;

/**
 * The moderator account's two numbers, above the Profile's tabs: models it
 * published and route lines it drew. Only the moderator's Profile shows this.
 */
export function ModeratorStats({ userId, wide }: { userId: string; wide: boolean }) {
  const stats = useModeratorStats(userId, true).data;
  return (
    <View style={styles.row}>
      <Tile icon="cube-outline" count={stats?.models} label="Models published" wide={wide} />
      <Tile icon="brush-outline" count={stats?.lines} label="Route lines drawn" wide={wide} />
    </View>
  );
}

function Tile({ icon, count, label, wide }: { icon: IconName; count: number | undefined; label: string; wide: boolean }) {
  const theme = useTheme();
  // A dash until the count is known, and if it can't be loaded: the tile is extra, not worth an error.
  const number = count == null ? '–' : String(count);
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${count ?? 'not loaded'}`}
      style={[styles.tile, wide ? styles.wideTile : styles.flex, { backgroundColor: theme.backgroundElement }]}>
      <View style={styles.top}>
        <Display style={styles.number}>{number}</Display>
        <Ionicons name={icon} size={22} color={theme.textSecondary} />
      </View>
      <AppText type="small" color="textSecondary" numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.two, paddingHorizontal: GUTTER, paddingTop: Spacing.two, paddingBottom: Spacing.two },
  tile: { borderRadius: 14, paddingHorizontal: Spacing.three, paddingVertical: Spacing.three - Spacing.one, gap: Spacing.half },
  flex: { flex: 1, minWidth: 0 },
  wideTile: { width: WIDE_TILE },
  top: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  number: { fontSize: 30, lineHeight: 36, letterSpacing: -0.6 },
});
