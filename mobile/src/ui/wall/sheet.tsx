import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const NATIVE_DRIVER = Platform.OS !== 'web';
/** Wide screens get a sheet this wide, centered, rather than one across the whole window. */
const MAX_WIDTH = 640;

/**
 * A sheet that slides up from the bottom over the page. Drag its top down or
 * tap above it to close it. `children` gets `dismiss`, to close it from inside.
 */
export function Sheet({
  top,
  children,
  closeLabel,
  onClose,
  share = 0.8,
}: {
  /** The part you drag to close it. */
  top: (dismiss: () => void) => ReactNode;
  children: (dismiss: () => void) => ReactNode;
  closeLabel: string;
  /** Called once the sheet has slid away. */
  onClose: () => void;
  /** How much of the window's height it takes. */
  share?: number;
}) {
  const theme = useTheme();
  const { height } = useWindowDimensions();
  const sheetHeight = Math.round(height * share);
  const [offset] = useState(() => new Animated.Value(sheetHeight));
  const latest = useRef({ sheetHeight, onClose });
  useEffect(() => {
    latest.current = { sheetHeight, onClose };
  });

  const [dismiss] = useState(() => () => {
    Animated.timing(offset, {
      toValue: latest.current.sheetHeight,
      duration: 180,
      useNativeDriver: NATIVE_DRIVER,
    }).start(() => latest.current.onClose());
  });
  const [pan] = useState(() => {
    const settle = () =>
      Animated.spring(offset, { toValue: 0, bounciness: 0, speed: 20, useNativeDriver: NATIVE_DRIVER }).start();
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => offset.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => (g.dy > 110 || g.vy > 0.8 ? dismiss() : settle()),
      onPanResponderTerminate: settle,
    });
  });

  useEffect(() => {
    Animated.spring(offset, { toValue: 0, bounciness: 0, speed: 16, useNativeDriver: NATIVE_DRIVER }).start();
  }, [offset]);

  const fade = offset.interpolate({ inputRange: [0, sheetHeight], outputRange: [1, 0], extrapolate: 'clamp' });

  return (
    <View style={[StyleSheet.absoluteFill, styles.passThrough]}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: fade }]}>
        <Pressable accessibilityLabel={closeLabel} style={styles.fill} onPress={dismiss} />
      </Animated.View>
      <View style={[StyleSheet.absoluteFill, styles.bottom]}>
        <Animated.View
          style={[
            styles.sheet,
            { height: sheetHeight, backgroundColor: theme.background, transform: [{ translateY: offset }] },
          ]}>
          <View {...pan.panHandlers}>
            <View style={[styles.grabber, { backgroundColor: theme.border }]} />
            {top(dismiss)}
          </View>
          {children(dismiss)}
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  passThrough: { pointerEvents: 'box-none' },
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
