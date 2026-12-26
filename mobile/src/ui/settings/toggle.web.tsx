import { StyleSheet, View } from 'react-native';

import { TapTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { MotionPressable } from '@/ui/motion';

/** The web Switch ties its input height to the thumb. Keep the track compact inside a full target. */
export function Toggle({ value, onChange, label }: { value: boolean; onChange: (on: boolean) => void; label: string }) {
  const theme = useTheme();
  return (
    <MotionPressable
      kind="choice"
      role="switch"
      accessibilityLabel={label}
      aria-checked={value}
      onPress={() => onChange(!value)}
      style={styles.target}>
      {({ hovered }) => (
        <View
          style={[
            styles.track,
            {
              alignItems: value ? 'flex-end' : 'flex-start',
              backgroundColor: value ? theme.accent : theme.textSecondary,
              borderColor: hovered ? theme.text : 'transparent',
            },
          ]}>
          <View style={[styles.thumb, { backgroundColor: value ? theme.accentText : theme.background }]} />
        </View>
      )}
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  target: { width: TapTarget, height: TapTarget, alignItems: 'center', justifyContent: 'center' },
  track: { width: 46, borderRadius: 14, padding: 2, borderWidth: 2 },
  thumb: { width: 20, height: 20, borderRadius: 10 },
});
