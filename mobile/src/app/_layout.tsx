import { QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, type Theme, ThemeProvider } from 'expo-router';
import { useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';

import { queryClient } from '@/data/queries';
import { useUploadQueue } from '@/data/uploads';

export default function RootLayout() {
  const scheme = useColorScheme();
  return (
    <QueryClientProvider client={queryClient}>
      <UploadQueue />
      <ThemeProvider value={scheme === 'dark' ? DARK : LIGHT}>
        <Stack screenOptions={{ headerShown: false }}>
          {/* The scan flow covers the whole screen, tab bar included, and has its own Close button. */}
          <Stack.Screen name="scan" options={{ presentation: 'fullScreenModal' }} />
          {/* One Filters sheet for every tab and the 3D viewer, so they all share the same filters. */}
          <Stack.Screen name="filters" options={{ presentation: 'modal', headerShown: true }} />
        </Stack>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

/** The navigation library's themes in the app's colors, so every screen is white (or black) like Home. */
function navTheme(base: Theme, colors: (typeof Colors)['light' | 'dark']): Theme {
  return {
    ...base,
    colors: { ...base.colors, primary: colors.accent, background: colors.background, card: colors.background, text: colors.text, border: colors.border },
  };
}
const LIGHT = navTheme(DefaultTheme, Colors.light);
const DARK = navTheme(DarkTheme, Colors.dark);

/** Runs the scan upload queue for as long as the app is open, on every screen. */
function UploadQueue() {
  useUploadQueue();
  return null;
}
