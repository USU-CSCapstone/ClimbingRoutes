import { type ReactNode, useEffect, useState } from 'react';
import { Animated, Platform, Pressable, type PressableProps, type StyleProp, StyleSheet, type ViewStyle } from 'react-native';

import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { choiceKeys } from '@/ui/control-keys';

export const NATIVE_DRIVER = Platform.OS !== 'web';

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
  const reduce = useReduceMotion();
  const disabled = Boolean(rest.disabled);
  const still = reduce !== false || disabled;
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [hover] = useState(() => new Animated.Value(0));
  const [held] = useState(() => new Animated.Value(0));
  const by = (to: number, restAt = 0) => hover.interpolate({ inputRange: [0, 1], outputRange: [restAt, to] });

  // Stop active springs too if the user changes the preference mid-press.
  useEffect(() => {
    if (still) {
      hover.setValue(0);
      held.setValue(0);
    }
  }, [still, hover, held]);

  function hoverTo(on: boolean) {
    if (Platform.OS !== 'web' || disabled) return;
    setHovered(on);
    if (!still) Animated.spring(hover, { toValue: on ? 1 : 0, ...HOVER_SPRING, useNativeDriver: NATIVE_DRIVER }).start();
  }
  function pressTo(on: boolean) {
    if (disabled) return;
    setPressed(on);
    if (!still) Animated.spring(held, { toValue: on ? 1 : 0, ...PRESS_SPRING, useNativeDriver: NATIVE_DRIVER }).start();
  }

  // Disabling a pressed control can cancel its release event.
  if (disabled && pressed) setPressed(false);
  if (disabled && hovered) setHovered(false);

  const state = { hovered: hovered && !pressed && !disabled, pressed: pressed && !disabled };
  const scale = Animated.multiply(by(grow, 1), held.interpolate({ inputRange: [0, 1], outputRange: [1, press] }));
  return (
    <AnimatedPressable
      {...(rest.role === 'switch' || rest.role === 'radio' || rest.role === 'checkbox' || rest.role === 'tab' ? choiceKeys : {})}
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
        state.hovered && styles.above,
        state.pressed && styles.pressed,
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
  pressed: { opacity: 0.8 },
  untouchable: { pointerEvents: 'none' },
});
