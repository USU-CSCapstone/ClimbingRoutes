import Ionicons from '@expo/vector-icons/Ionicons';
import { createContext, type ReactNode, type Ref, type ComponentRef, useContext, useState } from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';

import { Spacing, TapTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { MotionPressable } from '@/ui/motion';
import { useTypeface } from '@/ui/text';

// Both inputs edit the same query, including across a window resize or tab switch.
const Search = createContext<{ text: string; setText: (text: string) => void } | null>(null);
export function SearchProvider({ children }: { children: ReactNode }) {
  const [text, setText] = useState('');
  return <Search.Provider value={{ text, setText }}>{children}</Search.Provider>;
}

export function useGuideSearch() {
  return useContext(Search)!;
}

export function SearchField({ inputRef, value, onChange, onFocus, onSubmit, area = false, pill = false }: {
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
  value: string;
  onChange: (value: string) => void;
  onFocus?: () => void;
  onSubmit?: (value: string) => void;
  area?: boolean;
  pill?: boolean;
}) {
  const theme = useTheme();
  const font = useTypeface();
  const [focused, setFocused] = useState(false);
  const label = area ? 'Find a state or area' : 'Area, wall, route or grade';
  return (
    <View style={styles.box}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, {
        marginVertical: pill ? 6 : 5, borderWidth: 1, borderRadius: pill ? 30 : 14,
        backgroundColor: pill ? theme.backgroundElement : theme.raised,
        borderColor: focused ? theme.pine : pill ? theme.backgroundElement : theme.border,
      }]} />
      <Ionicons name="search-outline" size={18} color={theme.textSecondary} />
      <TextInput ref={inputRef} value={value} onChangeText={onChange} placeholder={label} accessibilityLabel={label}
        onFocus={() => { setFocused(true); onFocus?.(); }} onBlur={() => setFocused(false)}
        autoCapitalize="none" autoCorrect={false} returnKeyType="search"
        onSubmitEditing={(e) => onSubmit?.(e.nativeEvent.text)}
        placeholderTextColor={theme.textSecondary} style={[styles.input, font, { color: theme.text }]} />
      {value ? (
        <MotionPressable kind="icon" role="button" accessibilityLabel="Clear search" onPress={() => onChange('')} style={styles.end}>
          <Ionicons name="close-circle" size={20} color={theme.textSecondary} />
        </MotionPressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingLeft: Spacing.three },
  input: { position: 'relative', flex: 1, height: TapTarget, minWidth: 0, fontSize: 14, padding: 0,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } as object : {}) },
  end: { minHeight: TapTarget, minWidth: 44, justifyContent: 'center', alignItems: 'center' },
});
