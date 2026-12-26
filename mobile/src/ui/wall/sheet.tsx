import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Modal, PanResponder, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { NATIVE_DRIVER, useReduceMotion } from '@/ui/kit';

/** Wide screens get a sheet this wide, centered, rather than one across the whole window. */
const MAX_WIDTH = 640;

/**
 * A sheet that slides up from the bottom over the page. Drag its top down or
 * tap above it to close it. `children` gets `dismiss`, to close it from inside.
 */
export function Sheet({
  top,
  children,
  onClose,
  share = 0.8,
}: {
  /** The part you drag to close it. */
  top: (dismiss: () => void) => ReactNode;
  children: (dismiss: () => void) => ReactNode;
  /** Called once the sheet has slid away. */
  onClose: () => void;
  /** How much of the window's height it takes. */
  share?: number;
}) {
  const theme = useTheme();
  const { height } = useWindowDimensions();
  const sheetHeight = Math.round(height * share);
  const still = useReduceMotion() !== false;
  const [offset] = useState(() => new Animated.Value(still ? 0 : sheetHeight));
  const [phase, setPhase] = useState<'open' | 'dragging' | 'closing'>('open');
  const latest = useRef(onClose);
  useEffect(() => {
    latest.current = onClose;
  });

  const dismiss = () => setPhase('closing');
  const [pan] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderGrant: () => setPhase('dragging'),
      onPanResponderMove: (_, g) => offset.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => setPhase(g.dy > 110 || g.vy > 0.8 ? 'closing' : 'open'),
      onPanResponderTerminate: () => setPhase('open'),
    }),
  );

  // The finger owns the offset during a drag. Only automatic travel is optional.
  useEffect(() => {
    if (phase === 'dragging') return;
    const closing = phase === 'closing';
    if (still) {
      if (closing) latest.current();
      else offset.setValue(0);
      return;
    }
    const animation = closing
      ? Animated.timing(offset, { toValue: sheetHeight, duration: 180, useNativeDriver: NATIVE_DRIVER })
      : Animated.spring(offset, { toValue: 0, bounciness: 0, speed: 16, useNativeDriver: NATIVE_DRIVER });
    animation.start(({ finished }) => {
      if (finished && closing) latest.current();
    });
    return () => animation.stop();
  }, [offset, phase, sheetHeight, still]);

  const fade = offset.interpolate({ inputRange: [0, sheetHeight], outputRange: [1, 0], extrapolate: 'clamp' });

  return (
    <Modal visible transparent animationType="none" onRequestClose={dismiss} statusBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: fade }]}>
        <Pressable accessible={false} focusable={false} style={styles.fill} onPress={dismiss} />
      </Animated.View>
      <View style={[StyleSheet.absoluteFill, styles.bottom]}>
        <Animated.View
          style={[
            styles.sheet,
            { height: sheetHeight, backgroundColor: theme.background, transform: [{ translateY: offset }] },
          ]}>
          <View {...(phase === 'closing' ? {} : pan.panHandlers)}>
            <View style={[styles.grabber, { backgroundColor: theme.border }]} />
            {top(dismiss)}
          </View>
          {children(dismiss)}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(0, 0, 0, 0.35)' },
  fill: { flex: 1 },
  bottom: { justifyContent: 'flex-end', alignItems: 'center', pointerEvents: 'box-none' },
  sheet: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginTop: Spacing.two },
});
