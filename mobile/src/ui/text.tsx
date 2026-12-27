import { useFonts } from 'expo-font';
import { createContext, type ReactNode, useContext } from 'react';
import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';

import { type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type AppTextProps = TextProps & {
  type?: 'body' | 'title' | 'heading' | 'small';
  color?: ThemeColor;
  serif?: boolean;
};

const Loaded = createContext(false);

export function TypeProvider({ children }: { children: ReactNode }) {
  const [loaded] = useFonts({
    ManropeMedium: require('@/assets/fonts/Manrope_500Medium.ttf'),
    ManropeSemiBold: require('@/assets/fonts/Manrope_600SemiBold.ttf'),
    ManropeBold: require('@/assets/fonts/Manrope_700Bold.ttf'),
    ManropeExtraBold: require('@/assets/fonts/Manrope_800ExtraBold.ttf'),
    Fraunces: require('@/assets/fonts/Fraunces_500Medium.ttf'),
  });
  return <Loaded.Provider value={loaded}>{children}</Loaded.Provider>;
}

// Each file already includes its weight. A second weight would make browsers synthesize bold.
export function useTypeface(weight = 500, serif = false) {
  const loaded = useContext(Loaded);
  const fontFamily = serif ? 'Fraunces' : weight >= 800 ? 'ManropeExtraBold'
    : weight >= 700 ? 'ManropeBold' : weight >= 600 ? 'ManropeSemiBold' : 'ManropeMedium';
  return loaded ? { fontFamily, fontWeight: 'normal' as const } : undefined;
}

export function AppText({ style, type = 'body', color = 'text', serif, ...rest }: AppTextProps) {
  const theme = useTheme();
  const combined: TextStyle = { ...styles[type], ...StyleSheet.flatten(style) };
  const font = useTypeface(combined.fontWeight === 'bold' ? 700 : Number(combined.fontWeight), serif);
  return <Text style={[{ color: theme[color] }, combined, !combined.fontFamily && font]} {...rest} />;
}

const styles = StyleSheet.create({
  body: { fontSize: 16, lineHeight: 23 },
  title: { fontSize: 30, lineHeight: 36, fontWeight: '700', letterSpacing: -0.9 },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: '700', letterSpacing: -0.5 },
  small: { fontSize: 14, lineHeight: 20 },
});
