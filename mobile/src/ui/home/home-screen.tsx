import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { type ComponentRef, type ReactNode, useRef, useState } from 'react';
import { Animated, type ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MaxContentWidth, Spacing, TapTarget } from '@/constants/theme';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { useTheme } from '@/hooks/use-theme';
import { Credit } from '@/ui/components';
import { GuideTiles } from '@/ui/home/guide-tiles';
import { Hero, SHEET_OVERLAP } from '@/ui/home/hero';
import { NATIVE_DRIVER, useRise } from '@/ui/home/kit';
import { ScanSection } from '@/ui/home/scan-section';
import { GradeChoices } from '@/ui/guide/grades';
import { SectionLink } from '@/ui/guide/controls';
import { CANYON } from '@/ui/guide/media';
import { WallPoster } from '@/ui/guide/poster';
import { FEATURED_WALL } from '@/ui/home/featured-wall';
import { WallStage } from '@/ui/home/wall-stage';
import { CLIP, SectionTitle } from '@/ui/kit';
import { useHrefs } from '@/ui/nav';
import { SearchBox } from '@/ui/home/search-box';
import { WallList } from '@/ui/home/wall-list';
import { VIEWER_BACKGROUND } from '@/ui/wall/model-layer';

const SEARCH_BAR = 80;

export function HomeScreen() {
  const reduce = useReduceMotion();
  const theme = useTheme();
  const safe = useSafeAreaInsets();
  const focused = useIsFocused();
  const screen = useWindowDimensions();
  const hrefs = useHrefs();
  const wide = screen.width >= 760;
  const heroHeight = Math.round(Math.max(350, Math.min(wide ? 690 : 590, (screen.height - safe.top) * 0.53)));
  const [previewWidth, setPreviewWidth] = useState(0);
  const [scrollY] = useState(() => new Animated.Value(0));
  const onScroll = Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: NATIVE_DRIVER });

  // Where the scan steps sit in the page, for the "Add a wall" card to scroll to.
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const [bodyTop, setBodyTop] = useState(0);
  const [scanTop, setScanTop] = useState(0);
  const showScanSteps = () => scroller.current?.scrollTo({ y: bodyTop + scanTop - SEARCH_BAR, animated: reduce === false });

  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      {/* The top of the page is dark in both themes. Other tabs keep their own status bar. */}
      {focused ? <StatusBar style="light" /> : null}
      <View style={[styles.statusStrip, { height: safe.top }]} />
      <Animated.ScrollView
        ref={scroller}
        onScroll={onScroll}
        scrollEventThrottle={16}
        stickyHeaderIndices={[2]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <Hero width={screen.width} height={heroHeight} scrollY={scrollY} />
        <View style={[styles.sheet, { backgroundColor: theme.background }]}>
          <View style={[styles.column, styles.gutter, styles.features, wide && styles.wide]}>
            <View style={wide && styles.flex}>
              <View style={styles.line}>
                <SectionTitle>Featured wall</SectionTitle>
                <SectionLink label="All walls" onPress={() => router.push(hrefs.area(CANYON.uuid))} />
              </View>
              <WallPoster uuid={FEATURED_WALL.uuid} name={FEATURED_WALL.name} />
            </View>
            <View style={wide && styles.flex}>
              <View style={styles.line}><SectionTitle>Browse by grade</SectionTitle></View>
              <GradeChoices cards />
            </View>
          </View>
        </View>
        <View style={{ backgroundColor: theme.background }}>
          <View style={[styles.column, styles.gutter, styles.search]}><SearchBox /></View>
        </View>
        <View onLayout={(e) => setBodyTop(e.nativeEvent.layout.y)} style={[styles.column, styles.body]}>
          <Rise delay={260} style={styles.gutter}>
            <GuideTiles wide={wide} />
          </Rise>
          <Rise delay={320}>
            <WallList onAddWall={showScanSteps} />
          </Rise>
          <View style={[styles.gutter, styles.preview]}>
            <SectionTitle>Routes on Date Wall</SectionTitle>
            <View style={styles.stage} onLayout={(e) => setPreviewWidth(e.nativeEvent.layout.width)}>
              {previewWidth > 0 ? <WallStage width={previewWidth} height={Math.min(510, Math.max(340, previewWidth / 1.5))} focusX={0.3} /> : null}
            </View>
          </View>
          <Rise delay={400} onLayout={setScanTop}>
            <ScanSection />
          </Rise>
          <View style={styles.credit}><Credit /></View>
        </View>
      </Animated.ScrollView>
    </View>
  );
}

/** A section that fades and lifts into place when the page first shows. */
function Rise({ delay, style, onLayout, children }: { delay: number; style?: object; onLayout?: (y: number) => void; children: ReactNode }) {
  const rise = useRise(delay);
  return (
    <Animated.View onLayout={onLayout ? (e) => onLayout(e.nativeEvent.layout.y) : undefined} style={[style, rise]}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  statusStrip: { backgroundColor: VIEWER_BACKGROUND },
  sheet: { marginTop: -SHEET_OVERLAP, borderTopLeftRadius: SHEET_OVERLAP, borderTopRightRadius: SHEET_OVERLAP, paddingVertical: Spacing.two },
  column: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  gutter: { paddingHorizontal: Spacing.three + Spacing.one },
  features: { gap: Spacing.three },
  wide: { flexDirection: 'row', gap: Spacing.five },
  line: { minHeight: TapTarget, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', alignContent: 'center', marginBottom: Spacing.one },
  search: { paddingVertical: (SEARCH_BAR - TapTarget) / 2 },
  body: { gap: Spacing.five, paddingTop: Spacing.two, paddingBottom: Spacing.five },
  preview: { gap: Spacing.three },
  stage: { overflow: CLIP, borderRadius: 22, backgroundColor: VIEWER_BACKGROUND },
  credit: { alignItems: 'center' },
});
