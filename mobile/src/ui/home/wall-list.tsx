import Ionicons from '@expo/vector-icons/Ionicons';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import { usePublishedWalls } from '@/data/models';
import { useTheme } from '@/hooks/use-theme';
import { FEATURED_WALL } from '@/ui/home/featured-wall';
import { Display } from '@/ui/home/kit';
import { HoverShift, MotionPressable } from '@/ui/motion';
import { AppText } from '@/ui/text';
import { WallCard } from '@/ui/wall-card';

const CARD = { width: 244, height: 140, gap: Spacing.three - Spacing.one };

/**
 * Other walls with a published 3D model, as smaller cards that swipe
 * sideways, from the same list the map uses, so it works offline once loaded.
 * The last card leads to how a wall gets added. Hidden until the list has a wall.
 */
export function WallList({ onAddWall }: { onAddWall: () => void }) {
  const theme = useTheme();
  const screen = useWindowDimensions();
  const { data: published } = usePublishedWalls();
  // Home already has the featured wall in the route picker.
  const walls = published ? [...published].filter((id) => id !== FEATURED_WALL.uuid).sort() : [];
  if (!walls.length) return null;

  const width = Math.min(CARD.width, Math.round(Math.min(screen.width, MaxContentWidth) * 0.86));
  return (
    <View style={[styles.section, { borderColor: theme.border }]}>
      <View style={styles.head}>
        <AppText type="heading">More walls in 3D</AppText>
        <AppText type="small" color="textSecondary">
          {walls.length === 1 ? '1 wall' : `${walls.length} walls`}
        </AppText>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={width + CARD.gap}
        snapToAlignment="start"
        style={styles.scroller}
        contentContainerStyle={styles.rail}>
        {walls.map((uuid) => (
          <WallCard key={uuid} uuid={uuid} width={width} height={CARD.height} compact />
        ))}
        <MotionPressable
          kind="card"
          role="button"
          accessibilityLabel="Add a wall: how to scan one with your phone"
          onPress={onAddWall}
          style={({ hovered }) => [styles.add, { borderColor: hovered ? theme.accent : theme.border, backgroundColor: theme.background }]}>
          <HoverShift scale={1.12} style={[styles.plus, { backgroundColor: theme.backgroundElement }]}>
            <Ionicons name="add" size={22} color={theme.accent} />
          </HoverShift>
          <Display style={styles.addTitle}>Add a wall</Display>
          <AppText color="textSecondary" style={styles.addDetail}>
            Scan one with your phone
          </AppText>
        </MotionPressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { paddingVertical: Spacing.four, borderTopWidth: 1 },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: Spacing.three - Spacing.one },
  // Leave the cards room to rise inside the horizontal scroll view.
  scroller: { marginVertical: -Spacing.two },
  rail: { paddingVertical: Spacing.two, gap: CARD.gap },
  add: { width: 156, height: CARD.height, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', justifyContent: 'flex-end', gap: 2, padding: Spacing.three },
  plus: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 'auto' },
  addTitle: { fontSize: 16, lineHeight: 21, letterSpacing: -0.3 },
  addDetail: { fontSize: 13, lineHeight: 17 },
});
