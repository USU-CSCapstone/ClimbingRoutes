import Ionicons from '@expo/vector-icons/Ionicons';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import { usePublishedWalls } from '@/data/models';
import { useTheme } from '@/hooks/use-theme';
import { FEATURED_WALL } from '@/ui/home/featured-wall';
import { Display, SectionTitle } from '@/ui/home/kit';
import { HoverShift, MotionPressable } from '@/ui/motion';
import { AppText } from '@/ui/text';
import { CARD_HEIGHT, CARD_WIDTH, WallCard } from '@/ui/wall-card';

const CARD = { width: CARD_WIDTH, height: CARD_HEIGHT, gap: Spacing.three - Spacing.one };

/**
 * Every wall with a published 3D model, as large picture cards that swipe
 * sideways, from the same list the map uses, so it works offline once loaded.
 * The last card leads to how a wall gets added. Hidden until the list has a wall.
 */
export function WallList({ onAddWall }: { onAddWall: () => void }) {
  const theme = useTheme();
  const screen = useWindowDimensions();
  const { data: published } = usePublishedWalls();
  // The featured wall first, then the rest in an order that stays put between visits.
  const walls = published ? [...published].sort((a, b) => Number(b === FEATURED_WALL.uuid) - Number(a === FEATURED_WALL.uuid) || a.localeCompare(b)) : [];
  if (!walls.length) return null;

  const width = Math.min(CARD.width, Math.round(Math.min(screen.width, MaxContentWidth) * 0.86));
  return (
    <View>
      <View style={styles.head}>
        <SectionTitle>Walls in 3D</SectionTitle>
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
          <WallCard key={uuid} uuid={uuid} width={width} />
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
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: Spacing.three, marginBottom: Spacing.three - Spacing.one },
  // Leave the cards room to rise inside the horizontal scroll view.
  scroller: { marginVertical: -Spacing.two },
  rail: { paddingVertical: Spacing.two, gap: CARD.gap, paddingHorizontal: Spacing.three },
  add: { width: 156, height: CARD.height, borderRadius: 28, borderWidth: 2, borderStyle: 'dashed', justifyContent: 'flex-end', gap: 2, padding: Spacing.three },
  plus: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 'auto' },
  addTitle: { fontSize: 16, lineHeight: 21, letterSpacing: -0.3 },
  addDetail: { fontSize: 13, lineHeight: 17 },
});
