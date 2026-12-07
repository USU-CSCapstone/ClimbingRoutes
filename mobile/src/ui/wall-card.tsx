import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { Difficulty, SerifFont, Spacing, UngradedLine } from '@/constants/theme';
import { difficultyBand } from '@/core/grades';
import type { Grade, Uuid } from '@/core/types';
import { wallRoutes } from '@/core/walls';
import { useLatestModel, useRouteLines } from '@/data/models';
import { useArea } from '@/data/queries';
import { FEATURED_WALL } from '@/ui/home/featured-wall';
import { Display, Fade, GoCircle, Pressy } from '@/ui/kit';
import { wallHref } from '@/ui/nav';
import { AppText } from '@/ui/text';
import { VIEWER_BACKGROUND } from '@/ui/wall/model-layer';
import { OnModel, placeName, wallFacts } from '@/ui/wall/parts';
import type { ShownRoute } from '@/ui/wall/types';

/** Home's size for the card. */
export const CARD_WIDTH = 308;
export const CARD_HEIGHT = 264;
/** The featured still is shown this many times the card's width, and shifted, so its routes fill the card. */
const STILL = { scale: 700 / CARD_WIDTH, left: -98 / CARD_WIDTH, top: -98 / CARD_WIDTH };

/** One wall, dark like the 3D view it opens: its picture or its colors, what's drawn on it, and its grades as a bar. */
export function WallCard({
  uuid,
  width,
  height = CARD_HEIGHT,
  label,
}: {
  uuid: Uuid;
  width: number | '100%';
  height?: number;
  /** In place of the wall's name, for a card on the wall's own page, like "Open the 3D wall". */
  label?: { title: string; detail: string };
}) {
  const area = useArea(uuid);
  const model = useLatestModel(uuid);
  const lines = useRouteLines(model.data?.id);
  const frame = [styles.card, { width, height }];

  // The card keeps its place while the wall's name loads. A wall OpenBeta no longer has is left out.
  if (!area.data) return area.isPending ? <View style={frame} /> : null;

  const linesKnown = lines.data !== undefined;
  const routes: ShownRoute[] = wallRoutes(area.data.climbs, lines.data ?? []).map((r) => ({ ...r, color: lineColor(r.grade) }));
  const drawn = routes.filter((r) => r.line).length;
  // wallFacts gives the count, then the grade range if any route is graded, then what's drawn.
  const range = wallFacts(routes, false)[1];
  const badges = [linesKnown ? (drawn === 1 ? '1 route drawn' : `${drawn} routes drawn`) : null, range ?? null].filter((b): b is string => b != null);
  const place = placeName(area.data);
  const counts = bandCounts(routes);
  // The featured still is placed for a card 308 wide; a wider card shows it at that size, from the left.
  const still = typeof width === 'number' ? width : 308;
  const most = counts.indexOf(Math.max(...counts));

  return (
    <Pressy
      role="link"
      accessibilityLabel={[area.data.name, place, ...badges, 'View in 3D'].filter(Boolean).join(', ')}
      onPress={() => router.push(wallHref(uuid))}
      style={frame}>
      {uuid === FEATURED_WALL.uuid ? (
        <Image
          source={FEATURED_WALL.drawn}
          contentFit="fill"
          style={[styles.still, { width: still * STILL.scale, left: still * STILL.left, top: still * STILL.top }]}
        />
      ) : (
        // No picture of this wall yet, so it glows in the color of most of its routes.
        <Glow color={counts[most] ? Difficulty[most].line : UngradedLine} />
      )}
      <Fade
        color="#0F1013"
        stops={[
          [0.38, 0],
          [0.86, 0.94],
          [1, 0.94],
        ]}
      />
      {label ? null : (
        <View style={styles.badges}>
          {badges.map((badge, i) => (
            <View key={badge} style={styles.badge}>
              {i === 0 && linesKnown ? <Ionicons name="cube-outline" size={14} color={OnModel.text} /> : null}
              <AppText style={styles.badgeText}>{badge}</AppText>
            </View>
          ))}
        </View>
      )}
      <View style={styles.info}>
        <View style={styles.nameRow}>
          <View style={styles.flex}>
            {label ? (
              <Display numberOfLines={1} style={styles.label}>
                {label.title}
              </Display>
            ) : (
              <AppText numberOfLines={1} style={[styles.name, { fontFamily: SerifFont }]}>
                {area.data.name}
              </AppText>
            )}
            {label || place ? (
              <AppText numberOfLines={1} style={styles.place}>
                {label ? label.detail : place}
              </AppText>
            ) : null}
          </View>
          <GoCircle size={40} background={OnModel.text} color={VIEWER_BACKGROUND} />
        </View>
        {!label && counts.some(Boolean) ? (
          <View style={styles.grades}>
            {counts.map((count, band) =>
              count ? <View key={Difficulty[band].name} style={[styles.grade, { flex: count, backgroundColor: Difficulty[band].line }]} /> : null,
            )}
          </View>
        ) : null}
      </View>
    </Pressy>
  );
}

/** A soft light of one color from the card's top right corner. */
function Glow({ color }: { color: string }) {
  // Gradient ids are global on the web, so each glow needs its own.
  const id = useId();
  return (
    <Svg pointerEvents="none" width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 1 1" style={StyleSheet.absoluteFill}>
      <Defs>
        <RadialGradient id={id} cx="0.88" cy="0" rx="1.2" ry="0.95" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={color} stopOpacity="0.42" />
          <Stop offset="0.62" stopColor={color} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="1" height="1" fill={`url(#${id})`} />
    </Svg>
  );
}

/** How many of the wall's routes fall in each difficulty band, easiest first. */
function bandCounts(routes: ShownRoute[]): number[] {
  const counts = [0, 0, 0, 0];
  for (const r of routes) {
    const band = difficultyBand(r.grade);
    if (band != null) counts[band] += 1;
  }
  return counts;
}

/** The color the 3D view draws a route's line in. */
function lineColor(grade: Grade | null): string {
  const band = difficultyBand(grade);
  return band == null ? UngradedLine : Difficulty[band].line;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { borderRadius: 28, overflow: 'hidden', backgroundColor: VIEWER_BACKGROUND },
  still: { position: 'absolute', aspectRatio: FEATURED_WALL.aspect },
  badges: { position: 'absolute', left: 14, top: 14, right: 14, flexDirection: 'row', gap: 6 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: OnModel.background, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  badgeText: { color: OnModel.text, fontSize: 12.5, lineHeight: 17, fontWeight: '600' },
  info: { position: 'absolute', left: 18, right: Spacing.three, bottom: Spacing.three },
  nameRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  name: { color: OnModel.text, fontSize: 31, lineHeight: 35 },
  label: { color: OnModel.text, fontSize: 24, lineHeight: 29, letterSpacing: -0.6 },
  place: { color: OnModel.muted, fontSize: 14, lineHeight: 18 },
  grades: { flexDirection: 'row', gap: 3, marginTop: 14 },
  grade: { height: 5, borderRadius: 3 },
});
