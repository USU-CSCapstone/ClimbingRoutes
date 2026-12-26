// Small pieces Home's sections share: how things move, and a few shapes.
import { Inter_800ExtraBold } from '@expo-google-fonts/inter/800ExtraBold';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFonts } from 'expo-font';
import { type ReactNode, useEffect, useId, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  type PressableProps,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { Colors } from '@/constants/theme';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { MotionPressable, NATIVE_DRIVER } from '@/ui/motion';
import { AppText, type AppTextProps } from '@/ui/text';

export { NATIVE_DRIVER, useReduceMotion };
/** Quick to start, slow to settle. */
export const EASE_OUT = Easing.bezier(0.2, 0.7, 0.2, 1);
/**
 * `hidden` on phones. On the web a hidden box can still be scrolled, and the browser
 * does that to show whatever takes focus inside it, which slides a picture sideways.
 */
export const CLIP = (Platform.OS === 'web' ? 'clip' : 'hidden') as 'hidden';
/** Keeps a mouse click on the web from focusing what it clicks, which would scroll the page to it. Spread onto a pressable. */
export const NO_CLICK_FOCUS: object | null =
  Platform.OS === 'web' ? { onMouseDown: (e: { preventDefault(): void }) => e.preventDefault() } : null;
/** Text on a route's own color. */
export const INK = '#0B0C0E';
/** Dark glass, for controls and words that float over a picture or the 3D model. The same in both themes. */
export const OnModel = { background: 'rgba(15, 16, 19, 0.78)', text: Colors.dark.text, muted: Colors.dark.textSecondary };

/** Fades and lifts something into place once, when the page first shows. */
export function useRise(delay: number, distance = 18) {
  const reduce = useReduceMotion();
  const [progress] = useState(() => new Animated.Value(reduce === false ? 0 : 1));
  useEffect(() => {
    if (reduce !== false) return progress.setValue(1);
    const rise = Animated.timing(progress, { toValue: 1, duration: 520, delay, easing: EASE_OUT, useNativeDriver: NATIVE_DRIVER });
    rise.start();
    return () => rise.stop();
  }, [progress, delay, reduce]);
  return {
    opacity: progress,
    transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }],
  };
}

/** Cards and buttons keep the same feedback even when the spring is off. */
export function Pressy({
  style,
  ...rest
}: Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  return <MotionPressable {...rest} style={({ hovered }) => [style, hovered && styles.hover]} />;
}

/** A round arrow that says "this opens". */
export function GoCircle({ size, background, color }: { size: number; background: string; color: string }) {
  return (
    <View style={[styles.go, { width: size, height: size, borderRadius: size / 2, backgroundColor: background }]}>
      <Ionicons name="arrow-forward" size={Math.round(size * 0.5)} color={color} style={styles.upRight} />
    </View>
  );
}

/**
 * Home's title and headings, in Inter ExtraBold, which ships with the app so they
 * look the same on every phone and browser. The system fonts don't all have a
 * weight this heavy: Windows and Android jump to their blackest cut instead.
 * Until the font has loaded, and if it can't, this falls back to the system's bold.
 */
export function Display({ style, ...rest }: AppTextProps) {
  const [loaded] = useFonts({ Inter_800ExtraBold });
  return <AppText {...rest} style={[loaded ? styles.display : styles.displayFallback, style]} />;
}

export function SectionTitle({ children }: { children: string }) {
  return <Display style={styles.sectionTitle}>{children}</Display>;
}

/** A top-to-bottom fade of one color, from `stops` of [share of the height, opacity]. Fills its parent. */
export function Fade({ color, stops, style }: { color: string; stops: [number, number][]; style?: StyleProp<ViewStyle> }) {
  // Gradient ids are global on the web, so each fade needs its own.
  const id = useId();
  return (
    <Svg pointerEvents="none" width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 1 1" style={[StyleSheet.absoluteFill, style]}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          {stops.map(([at, opacity]) => (
            <Stop key={at} offset={at} stopColor={color} stopOpacity={opacity} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="1" height="1" fill={`url(#${id})`} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  hover: { opacity: 0.9 },
  go: { alignItems: 'center', justifyContent: 'center' },
  upRight: { transform: [{ rotate: '-45deg' }] },
  // No weight beside the family: the file is the weight, and asking for more would thicken it again on the web.
  display: { fontFamily: 'Inter_800ExtraBold' },
  displayFallback: { fontWeight: '700' },
  sectionTitle: { fontSize: 22, lineHeight: 26, letterSpacing: -0.6 },
});
