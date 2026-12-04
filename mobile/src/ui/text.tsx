import { Inter_800ExtraBold } from '@expo-google-fonts/inter/800ExtraBold';
import { useFonts } from 'expo-font';
import { StyleSheet, Text, type TextProps } from 'react-native';

import { type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type AppTextProps = TextProps & {
  type?: 'body' | 'title' | 'heading' | 'small' | 'label';
  color?: ThemeColor;
};

/**
 * The app's text. Titles and headings are Inter ExtraBold, as on Home, which
 * ships with the app; until it has loaded, and if it can't, they're the system's bold.
 */
export function AppText(props: AppTextProps) {
  return props.type === 'title' || props.type === 'heading' ? <Heading {...props} /> : <Plain {...props} />;
}

function Plain({ style, type = 'body', color = 'text', ...rest }: AppTextProps) {
  const theme = useTheme();
  return <Text style={[{ color: theme[color] }, styles[type], style]} {...rest} />;
}

function Heading({ style, type = 'heading', color = 'text', ...rest }: AppTextProps) {
  const theme = useTheme();
  const [loaded] = useFonts({ Inter_800ExtraBold });
  return <Text style={[{ color: theme[color] }, styles[type], loaded && inter[type as 'title' | 'heading'], style]} {...rest} />;
}

const styles = StyleSheet.create({
  body: { fontSize: 17, lineHeight: 24 },
  title: { fontSize: 30, lineHeight: 36, fontWeight: '700' },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: '700' },
  small: { fontSize: 15, lineHeight: 20 },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
});

// No weight beside the family: the file is the weight, and asking for more would thicken it again on the web.
const inter = StyleSheet.create({
  title: { fontFamily: 'Inter_800ExtraBold', fontWeight: 'normal', letterSpacing: -0.8 },
  heading: { fontFamily: 'Inter_800ExtraBold', fontWeight: 'normal', letterSpacing: -0.4 },
});
