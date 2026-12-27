import Ionicons from '@expo/vector-icons/Ionicons';
import { type ComponentRef, useRef, useState } from 'react';
import { Animated, type ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Guide, Spacing, TapTarget } from '@/constants/theme';
import { useArea } from '@/data/queries';
import { useGuideLayout } from '@/hooks/use-guide-layout';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { useTheme } from '@/hooks/use-theme';
import { Credit } from '@/ui/components';
import { GradeChoices } from '@/ui/guide/grades';
import { CANYON } from '@/ui/guide/media';
import { tap } from '@/ui/haptics';
import { FEATURED_ROUTES, FEATURED_WALL } from '@/ui/home/featured-wall';
import { Hero } from '@/ui/home/hero';
import { ScanSection } from '@/ui/home/scan-section';
import { WallList } from '@/ui/home/wall-list';
import { WallStage } from '@/ui/home/wall-stage';
import { CLIP, Headline, NATIVE_DRIVER, SectionTitle } from '@/ui/kit';
import { HoverShift, MotionPressable } from '@/ui/motion';
import { AppText } from '@/ui/text';
import { HomeBar } from '@/ui/top-nav';

export function HomeScreen() {
  const reduce = useReduceMotion();
  const theme = useTheme();
  const safe = useSafeAreaInsets();
  const { wide, gutter } = useGuideLayout();
  const [scrollY] = useState(() => new Animated.Value(0));
  const onScroll = Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: NATIVE_DRIVER });
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const [scanTop, setScanTop] = useState(0);
  return (
    <View style={[styles.flex, { backgroundColor: theme.background, paddingTop: wide ? 0 : safe.top }]}>
      <Animated.ScrollView ref={scroller} onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false}>
        {wide ? null : <HomeBar />}
        <Hero scrollY={scrollY} />
        <Picker />
        <View style={[styles.more, { marginHorizontal: gutter, borderColor: theme.border }]}>
          <SectionTitle>Browse by grade</SectionTitle>
          <GradeChoices cards />
          <WallList onAddWall={() => scroller.current?.scrollTo({ y: scanTop, animated: reduce === false })} />
        </View>
        <View onLayout={(e) => setScanTop(e.nativeEvent.layout.y)} style={{ paddingHorizontal: gutter, paddingBottom: Spacing.five }}>
          <ScanSection />
          <Credit />
        </View>
      </Animated.ScrollView>
    </View>
  );
}

function Picker() {
  const theme = useTheme();
  const { wide, height, width, gutter, gap } = useGuideLayout();
  const { data } = useArea(FEATURED_WALL.uuid);
  const [picked, setPicked] = useState(-1);
  function choose(i: number) {
    tap();
    setPicked((current) => current === i ? -1 : i);
  }
  const stage = (
    <View style={[styles.stage, wide ? { flex: 1.75, minHeight: Math.max(330, Math.min(460, height * 0.42)) }
      : { height: Math.min(360, Math.max(205, height * 0.27)) }]}>
      <WallStage picked={picked} onPick={choose} expand />
    </View>
  );
  const sport = data?.climbs.every((c) => c.disciplines.includes('sport')) ?? true;
  return (
    <View style={[{ paddingHorizontal: gutter, paddingVertical: wide ? 40 : Spacing.three + 2, paddingBottom: 48 },
      wide && { flexDirection: 'row', gap }]}>
      <View style={[styles.details, wide && styles.flex]}>
        <View style={styles.line}>
          <Ionicons name="location-outline" size={17} color={theme.accent} />
          <AppText color="accent" style={styles.place}>{CANYON.name}, Utah</AppText>
        </View>
        <View style={styles.line}>
          <Headline style={[styles.name, wide && { fontSize: Math.min(46, width * 0.035), lineHeight: 57 }]}>{FEATURED_WALL.name}</Headline>
          <Ionicons name="cube-outline" size={17} color={theme.accent} />
          <AppText color="accent" style={styles.bold}>3D</AppText>
        </View>
        <AppText color="textSecondary" type="small" style={styles.detail}>
          {data?.totalClimbs ?? 6}{sport ? ' sport' : ''} routes · {FEATURED_ROUTES.length} mapped in 3D
        </AppText>
        {wide ? null : stage}
        <View style={wide ? styles.list : styles.choices}>
          {FEATURED_ROUTES.map((route, i) => (
            <MotionPressable key={route.name} kind={wide ? 'row' : 'choice'} role="button" aria-pressed={i === picked}
              accessibilityLabel={route.name + ', ' + route.grade} onPress={() => choose(i)}
              style={({ hovered }) => [styles.hit, wide ? { minHeight: 64, borderTopWidth: 1, borderColor: theme.border }
                : styles.choice, (hovered || picked === i) && { backgroundColor: theme.backgroundElement }]}>
              <View style={[styles.dot, { backgroundColor: Guide.lines[i] }]}>
                <AppText style={styles.number}>{i + 4}</AppText>
              </View>
              <View style={[styles.flex, wide && styles.line]}>
                <AppText numberOfLines={1} adjustsFontSizeToFit style={[styles.bold, wide && styles.route]}>{route.name}</AppText>
                <AppText style={[styles.grade, wide && { fontSize: 16 }]}>{route.grade}</AppText>
              </View>
              {wide ? <HoverShift x={3}><Ionicons name="chevron-forward" color={theme.textSecondary} size={17} /></HoverShift> : null}
            </MotionPressable>
          ))}
        </View>
      </View>
      {wide ? stage : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  details: { paddingTop: Spacing.one },
  line: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  name: { flex: 1, fontSize: 29, lineHeight: 38, letterSpacing: -1.15, marginVertical: Spacing.one },
  place: { fontSize: 14, lineHeight: 18, fontWeight: '600' },
  detail: { marginBottom: Spacing.three - Spacing.one },
  stage: { borderRadius: Spacing.three, overflow: CLIP },
  list: { marginTop: 'auto', paddingTop: Spacing.three },
  choices: { flexDirection: 'row', gap: Spacing.one, marginTop: Spacing.three - Spacing.one },
  hit: { minHeight: TapTarget, flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: Spacing.one },
  choice: { flex: 1, borderRadius: 10, gap: 6 },
  dot: { minWidth: 23, height: 23, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  number: { fontWeight: '800', color: Guide.ink, fontSize: 12, lineHeight: 16 },
  bold: { fontSize: 13.5, lineHeight: 18, fontWeight: '700', letterSpacing: -0.25 },
  grade: { fontSize: 12, lineHeight: 18, fontWeight: '600' },
  route: { flex: 1, fontSize: 17, lineHeight: 24 },
  more: { gap: Spacing.three, paddingVertical: Spacing.five, borderTopWidth: 1 },
});
