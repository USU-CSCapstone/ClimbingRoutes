import { Switch, View } from 'react-native';

import { Colors, TapTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { tap } from '@/ui/haptics';

/** Leave room around the native switch for its hit padding. */
export function Toggle({ value, onChange, label }: { value: boolean; onChange: (on: boolean) => void; label: string }) {
  const theme = useTheme();
  return (
    <View style={{ minHeight: TapTarget, minWidth: TapTarget, alignItems: 'center', justifyContent: 'center' }}>
      <Switch
        accessibilityLabel={label}
        hitSlop={TapTarget / 2}
        value={value}
        onValueChange={(on) => {
          tap();
          onChange(on);
        }}
        trackColor={{ false: theme.border, true: theme.accent }}
        thumbColor={Colors.light.background}
      />
    </View>
  );
}
