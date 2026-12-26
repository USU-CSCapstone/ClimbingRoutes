import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, type PointerEvent, type PressableProps, type StyleProp, StyleSheet, type ViewStyle } from 'react-native';

import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { choiceKeys } from '@/ui/control-keys';

export const NATIVE_DRIVER = Platform.OS !== 'web';

/** About 200 ms to arrive, with a small overshoot: lively, short of a bounce. */
const HOVER_SPRING = { stiffness: 380, damping: 26, mass: 1 };
/** Quicker and firmer, so a press answers at once. */
const PRESS_SPRING = { stiffness: 600, damping: 38, mass: 1 };

/** How far a press gives: small items, round buttons, and full-width rows, where more looks like the page jumping. */
export const PRESS = { small: 0.97, round: 0.93, row: 0.985 } as const;

// Match the moderator dashboard. Wide rows lift without growing over their neighbours.
const MOVEMENT = {
  button: { lift: 2, grow: 1.015, press: PRESS.small },
  choice: { lift: 1.5, grow: 1.045, press: PRESS.small },
  icon: { lift: 0, grow: 1.1, press: PRESS.round },
  row: { lift: 1.5, grow: 1, press: PRESS.row },
  card: { lift: 3, grow: 1.012, press: PRESS.row },
  link: { lift: 1.5, grow: 1, press: PRESS.small },
  custom: { lift: 0, grow: 1, press: PRESS.small },
} as const;

/** Inputs, inline links and drag handles keep their own touch responders. */
export function usePointerHover() {
  const [hovered, setHovered] = useState(false);
  const pointerProps = NATIVE_DRIVER ? {} : {
    onPointerEnter: (event: PointerEvent) => setHovered(event.nativeEvent.pointerType !== 'touch'),
    onPointerLeave: () => setHovered(false),
  };
  return { hovered, pointerProps };
}

const Hover = createContext<Animated.Value | null>(null);

/** Move the arrow or action with its parent, without a second tap target or spring. */
export function HoverShift({
  x = 0,
  y = 0,
  scale = 1,
  children,
  style,
}: {
  x?: number;
  y?: number;
  scale?: number;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const hover = useContext(Hover);
  if (!hover || NATIVE_DRIVER) return <Animated.View style={style}>{children}</Animated.View>;
  const by = (to: number, from = 0) => hover.interpolate({ inputRange: [0, 1], outputRange: [from, to] });
  return (
    <Animated.View style={[style, { transform: [{ translateX: by(x) }, { translateY: by(y) }, { scale: by(scale, 1) }] }]}>
      {children}
    </Animated.View>
  );
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Hover-out and press-out can arrive in either order when a drag cancels a press.
// Drive each spring from the resulting state, including changes to reduced motion.
function useSpring(active: boolean, still: boolean, spring: typeof HOVER_SPRING) {
  const [value] = useState(() => new Animated.Value(0));
  const wasActive = useRef(false);
  useEffect(() => {
    if (still) {
      wasActive.current = false;
      value.setValue(0);
      return;
    }
    // Don't start two springs for every resting row when a list mounts.
    if (!active && !wasActive.current) return;
    wasActive.current = active;
    const animation = Animated.spring(value, {
      ...spring,
      toValue: active ? 1 : 0,
      useNativeDriver: NATIVE_DRIVER,
    });
    animation.start();
    return () => animation.stop();
  }, [active, still, spring, value]);
  return value;
}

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
  kind = 'button',
  press = MOVEMENT[kind].press,
  grow = MOVEMENT[kind].grow,
  lift = MOVEMENT[kind].lift,
  slide = 0,
  shadow = kind === 'row' ? '0 4px 14px rgba(0, 0, 0, 0.08)' : undefined,
  radius = 12,
  style,
  children,
  onHoverIn,
  onHoverOut,
  onPressIn,
  onPressOut,
  ...rest
}: Omit<PressableProps, 'style' | 'children'> & {
  kind?: keyof typeof MOVEMENT;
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

  // Disabling a pressed control can cancel its release event.
  if (disabled && pressed) setPressed(false);
  if (disabled && hovered) setHovered(false);

  const state = { hovered: hovered && !pressed && !disabled, pressed: pressed && !disabled };
  const hover = useSpring(state.hovered, still, HOVER_SPRING);
  const held = useSpring(state.pressed, still, PRESS_SPRING);
  const by = (to: number, restAt = 0) => hover.interpolate({ inputRange: [0, 1], outputRange: [restAt, to] });
  const scale = Animated.multiply(by(grow, 1), held.interpolate({ inputRange: [0, 1], outputRange: [1, press] }));
  return (
    <AnimatedPressable
      {...(rest.role === 'switch' || rest.role === 'radio' || rest.role === 'checkbox' || rest.role === 'tab' ? choiceKeys : {})}
      {...rest}
      onHoverIn={(e) => {
        if (!NATIVE_DRIVER && !disabled) setHovered(true);
        onHoverIn?.(e);
      }}
      onHoverOut={(e) => {
        setHovered(false);
        onHoverOut?.(e);
      }}
      onPressIn={(e) => {
        if (!disabled) setPressed(true);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPressed(false);
        onPressOut?.(e);
      }}
      style={[
        typeof style === 'function' ? style(state) : style,
        // Above its neighbours while lifted, so its shadow isn't cut by the next row.
        state.hovered && styles.above,
        state.hovered && kind === 'card' && styles.cardHover,
        state.hovered && kind !== 'custom' && styles.hover,
        state.pressed && styles.pressed,
        { transform: [{ translateX: by(slide) }, { translateY: by(-lift) }, { scale }] },
      ]}>
      {shadow && !still && !NATIVE_DRIVER ? (
        <Animated.View style={[StyleSheet.absoluteFill, styles.untouchable, { borderRadius: radius, boxShadow: shadow, opacity: hover }]} />
      ) : null}
      <Hover.Provider value={hover}>
        {typeof children === 'function' ? children({ ...state, hover, by }) : children}
      </Hover.Provider>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  above: { zIndex: 1 },
  hover: { opacity: 0.94 },
  cardHover: { boxShadow: '0 6px 16px rgba(0, 0, 0, 0.18)' },
  pressed: { opacity: 0.8 },
  untouchable: { pointerEvents: 'none' },
});
