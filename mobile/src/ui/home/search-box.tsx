import Ionicons from '@expo/vector-icons/Ionicons';
import { type Href, router } from 'expo-router';
import { useState } from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';

import { Spacing, TapTarget } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { MotionPressable, usePointerHover } from '@/ui/motion';

/**
 * Home's search box. It opens the Search tab with what was typed, which runs the
 * search there. `raised` is for a wide screen, where it lies over the edge between
 * the dark band and the page and needs an outline and a shadow to sit on both.
 */
export function SearchBox({ raised }: { raised?: boolean }) {
  const theme = useTheme();
  const dark = useColorScheme() === 'dark';
  const { hovered, pointerProps } = usePointerHover();
  const [focused, setFocused] = useState(false);
  const [text, setText] = useState('');
  const query = text.trim();

  function search() {
    router.navigate(
      (query ? { pathname: '/(tabs)/(search)/search', params: { q: query } } : '/(tabs)/(search)/search') as Href,
    );
    setText('');
  }

  return (
    <View
      {...pointerProps}
      style={[
        styles.box,
        { backgroundColor: theme.backgroundElement },
        raised && [styles.raised, { borderColor: theme.border }, !dark && { backgroundColor: theme.background }],
        hovered && { borderColor: theme.textSecondary },
        focused && { borderColor: theme.accent },
      ]}>
      <Ionicons name="search" size={21} color={hovered || focused ? theme.accent : theme.textSecondary} />
      <TextInput
        value={text}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChangeText={setText}
        onSubmitEditing={search}
        placeholder="Search routes and areas"
        placeholderTextColor={theme.textSecondary}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        accessibilityLabel="Search routes and areas"
        style={[styles.input, { color: theme.text }]}
      />
      {query ? (
        <MotionPressable kind="icon" role="button" onPress={search} style={styles.end} accessibilityLabel="Search">
          <Ionicons name="arrow-forward-circle" size={30} color={theme.accent} />
        </MotionPressable>
      ) : null}
    </View>
  );
}

const HEIGHT = TapTarget;

const styles = StyleSheet.create({
  box: {
    height: HEIGHT,
    borderRadius: HEIGHT / 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + Spacing.half,
    paddingLeft: Spacing.three + Spacing.half,
    paddingRight: Spacing.two,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  raised: { boxShadow: '0 8px 24px rgba(0, 0, 0, 0.22)' },
  end: { minWidth: TapTarget, minHeight: TapTarget, alignItems: 'center', justifyContent: 'center', marginRight: -Spacing.two },
  input: { flex: 1, fontSize: 17, height: HEIGHT, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null) },
});
