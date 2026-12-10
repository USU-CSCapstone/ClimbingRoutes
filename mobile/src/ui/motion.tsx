// Hover and press motion for the moderator's Profile and Settings (#84). One
// pressable that gives under the finger and, on the web, lifts, slides or grows
// under the mouse with a soft spring. It's opt-in: other pages keep their own
// feedback. With less motion asked for, only the tints change.
import { type ReactNode, useState } from 'react';
import { Animated, Platform, Pressable, type PressableProps, type StyleProp, StyleSheet, type ViewStyle } from 'react-native';

import { NATIVE_DRIVER, useReduceMotion } from '@/ui/kit';

/** About 200 ms to arrive, with a small overshoot: lively, short of a bounce. */
const HOVER_SPRING = { stiffness: 380, damping: 26, mass: 1 };
/** Quicker and firmer, so a press answers at once. */
const PRESS_SPRING = { stiffness: 600, damping: 38, mass: 1 };

/** How far a press gives: small items, round buttons, and full-width rows, where more looks like the page jumping. */
export const PRESS = { small: 0.97, round: 0.93, row: 0.985 } as const;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Whether the pointer is over it and whether it's held. Hover only ever turns on on the web. */
export interface MotionState {
  hovered: boolean;
  pressed: boolean;
}

export interface Motion extends MotionState {
  /** 0 at rest and 1 under the mouse, springing between. It stays 0 when less motion is asked for. */
  hover: Animated.Value;
  /** A number that moves from `rest` to `to` with the hover. */
  by: (to: number, rest?: number) => Animated.AnimatedInterpolation<number>;
}

/**
 * A pressable with motion. The whole thing scales by `press` while held, and
 * under the mouse grows to `grow`, rises `lift` px and moves `slide` px right.
 * `shadow` (a boxShadow) fades in under the mouse, drawn on a layer behind the
 * content with the corners of `radius`. `style` and `children` can be
 * functions of the state, for tints and for parts that move on their own.
 */
export function MotionPressable({
  press = PRESS.small,
  grow = 1,
  lift = 0,
  slide = 0,
  shadow,
  radius = 0,
  style,
  children,
  onHoverIn,
  onHoverOut,
  onPressIn,
  onPressOut,
  ...rest
}: Omit<PressableProps, 'style' | 'children'> & {
  press?: number;
  grow?: number;
  lift?: number;
  slide?: number;
  shadow?: string;
  radius?: number;
  style?: StyleProp<ViewStyle> | ((state: MotionState) => StyleProp<ViewStyle>);
  children: ReactNode | ((motion: Motion) => ReactNode);
}) {
  const still = useReduceMotion() === true;
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [hover] = useState(() => new Animated.Value(0));
  const [held] = useState(() => new Animated.Value(0));
  const spring = (value: Animated.Value, toValue: number, config: typeof HOVER_SPRING) =>
    Animated.spring(value, { toValue, ...config, useNativeDriver: NATIVE_DRIVER }).start();
  const by = (to: number, restAt = 0) => hover.interpolate({ inputRange: [0, 1], outputRange: [restAt, to] });

  // The springs run only when they're wanted, so with less motion asked for everything stays put.
  function hoverTo(on: boolean) {
    // A phone or an iPad with a mouse could hover too, but the motion is for the web.
    if (Platform.OS !== 'web') return;
    setHovered(on);
    if (!still) spring(hover, on ? 1 : 0, HOVER_SPRING);
  }
  function pressTo(on: boolean) {
    setPressed(on);
    if (!still) spring(held, on ? 1 : 0, PRESS_SPRING);
  }

  const state = { hovered, pressed };
  const scale = Animated.multiply(by(grow, 1), held.interpolate({ inputRange: [0, 1], outputRange: [1, press] }));
  return (
    <AnimatedPressable
      {...rest}
      onHoverIn={(e) => {
        hoverTo(true);
        onHoverIn?.(e);
      }}
      onHoverOut={(e) => {
        hoverTo(false);
        onHoverOut?.(e);
      }}
      onPressIn={(e) => {
        pressTo(true);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        pressTo(false);
        onPressOut?.(e);
      }}
      style={[
        typeof style === 'function' ? style(state) : style,
        // Above its neighbours while lifted, so its shadow isn't cut by the next row.
        hovered && styles.above,
        { transform: [{ translateX: by(slide) }, { translateY: by(-lift) }, { scale }] },
      ]}>
      {shadow && !still ? (
        <Animated.View style={[StyleSheet.absoluteFill, styles.untouchable, { borderRadius: radius, boxShadow: shadow, opacity: hover }]} />
      ) : null}
      {typeof children === 'function' ? children({ ...state, hover, by }) : children}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  above: { zIndex: 1 },
  untouchable: { pointerEvents: 'none' },
});
