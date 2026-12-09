import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import type { ReactNode } from 'react';

import { MaxContentWidth, Spacing, WideContentWidth } from '@/constants/theme';
import { FEATURED_WALL } from '@/ui/home/featured-wall';
import { CLIP, Display, EASE_OUT, Fade, NATIVE_DRIVER, useReduceMotion, useRise } from '@/ui/home/kit';
import { WallStage } from '@/ui/home/wall-stage';
import { VIEWER_BACKGROUND } from '@/ui/wall/model-layer';
import { OnModel } from '@/ui/wall/parts';

/** How far the page's rounded top reaches up over the picture on a phone. */
export const SHEET_OVERLAP = 28;
/** How far the search box reaches up into the dark band on a wide screen: half its height. */
export const SEAM_OVERLAP = 28;
/** Dark space kept under the picture, behind the page, for it to stretch into when the page is pulled down. */
const STRETCH_ROOM = 400;
/** The shade behind the title: solid, then thinning out over the rock. */
const SHADE_HEIGHT = 190;
/** The share of the picture's overflow cut from its left, which centers the routes on a phone. */
const FOCUS_X = 0.3;
/** The share of a wide screen's content width the picture takes, beside the app's name. */
const WIDE_PICTURE = 0.55;
/** The widest the picture gets in a wide browser window, where it sits beside the search box. */
const WEB_PICTURE = 600;

/**
 * The top of Home on a phone: the wall fills the screen's width and stays where
 * it is while the page slides up over it. It drifts and dims a little as it's
 * covered, and stretches when the page is pulled down. `scrollY` is how far the
 * page has scrolled.
 */
export function PhoneHero({ width, height, scrollY }: { width: number; height: number; scrollY: Animated.Value }) {
  const reduce = useReduceMotion();
  const title = useRise(120);

  // The picture starts a touch too close and eases back as the page opens.
  const [settle] = useState(() => new Animated.Value(1.09));
  useEffect(() => {
    if (reduce == null) return;
    if (reduce) return settle.setValue(1);
    const ease = Animated.timing(settle, { toValue: 1, duration: 1600, easing: EASE_OUT, useNativeDriver: NATIVE_DRIVER });
    ease.start();
    return () => ease.stop();
  }, [settle, reduce]);

  // Moving down exactly as fast as the page scrolls up is what holds it in place.
  const pinned = scrollY.interpolate({ inputRange: [-1, 0, height, height + 1], outputRange: [-1, 0, height, height] });
  const drift = scrollY.interpolate({ inputRange: [0, height], outputRange: [0, -0.12 * height], extrapolate: 'clamp' });
  const stretch = scrollY.interpolate({ inputRange: [-height, 0, height], outputRange: [2, 1, 1.12], extrapolateRight: 'clamp' });
  const dim = scrollY.interpolate({ inputRange: [0, height * 0.8], outputRange: [0, 0.55], extrapolate: 'clamp' });
  const titleFade = scrollY.interpolate({ inputRange: [0, 220], outputRange: [1, 0], extrapolate: 'clamp' });

  return (
    // Shorter than the picture, so the page's rounded top starts over it.
    <View style={{ height: height - SHEET_OVERLAP }}>
      <Animated.View style={[styles.pinned, { height: height + STRETCH_ROOM, transform: [{ translateY: pinned }] }]}>
        <Animated.View
          style={[styles.art, { width, height, transform: [{ translateY: drift }, { scale: Animated.multiply(settle, stretch) }] }]}>
          <WallStage width={width} height={height} focusX={FOCUS_X} />
        </Animated.View>
        <View pointerEvents="none" style={styles.shade}>
          <Fade
            color={VIEWER_BACKGROUND}
            stops={[
              [0, 1],
              [0.28, 1],
              [0.56, 0.72],
              [1, 0],
            ]}
          />
        </View>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dim, { opacity: dim }]} />
        <Animated.View
          pointerEvents="none"
          style={[styles.titles, { opacity: Animated.multiply(title.opacity, titleFade), transform: title.transform }]}>
          <Display style={styles.name}>Climbing Routes</Display>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

/**
 * The top of Home on a wide screen: a dark band with the wall in it. The search
 * box isn't in here: the page lays it over the band's bottom edge, which is
 * what the extra room at the bottom is for.
 *
 * With no `children`, the app's name is on the left with the wall beside it.
 * A wide browser window already has the name in the bar across its top, so
 * there the page passes the search box and the ways into the guide as
 * `children`, which take the left side, and the band reaches as wide as the bar.
 */
export function WideHero({ width, children }: { width: number; children?: ReactNode }) {
  if (children) {
    const room = Math.min(width, WideContentWidth) - Spacing.three * 2;
    const pictureWidth = Math.min(WEB_PICTURE, Math.round(room * 0.5));
    const pictureHeight = Math.round(pictureWidth / FEATURED_WALL.aspect);
    return (
      <View style={styles.band}>
        <View style={[styles.wideRow, styles.webRow]}>
          <View style={styles.webSide}>{children}</View>
          <View style={[styles.widePicture, { width: pictureWidth, height: pictureHeight }]}>
            <WallStage width={pictureWidth} height={pictureHeight} />
          </View>
        </View>
      </View>
    );
  }
  const inner = Math.min(width, MaxContentWidth) - Spacing.three * 2;
  const pictureWidth = Math.round(inner * WIDE_PICTURE);
  const pictureHeight = Math.round(pictureWidth / FEATURED_WALL.aspect);
  return (
    <View style={styles.band}>
      <View style={styles.wideRow}>
        <View style={styles.wideText}>
          <Display numberOfLines={1} adjustsFontSizeToFit style={[styles.name, styles.nameWide]}>
            Climbing Routes
          </Display>
        </View>
        <View style={[styles.widePicture, { width: pictureWidth, height: pictureHeight }]}>
          <WallStage width={pictureWidth} height={pictureHeight} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pinned: { position: 'absolute', top: 0, left: 0, right: 0, overflow: CLIP, backgroundColor: VIEWER_BACKGROUND },
  art: { transformOrigin: 'top' },
  shade: { position: 'absolute', top: 0, left: 0, right: 0, height: SHADE_HEIGHT },
  dim: { backgroundColor: VIEWER_BACKGROUND },
  titles: { position: 'absolute', top: Spacing.three, left: Spacing.three, right: Spacing.three },
  name: { color: OnModel.text, fontSize: 40, lineHeight: 42, letterSpacing: -1.4 },
  nameWide: { fontSize: 42, lineHeight: 46, letterSpacing: -1.5 },
  band: { backgroundColor: VIEWER_BACKGROUND },
  wideRow: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three + Spacing.one,
    paddingBottom: Spacing.three + Spacing.one + SEAM_OVERLAP,
  },
  wideText: { flex: 1 },
  webRow: { maxWidth: WideContentWidth, gap: Spacing.five, paddingVertical: Spacing.four },
  webSide: { flex: 1, gap: Spacing.three },
  widePicture: { overflow: CLIP, borderRadius: 22 },
});
