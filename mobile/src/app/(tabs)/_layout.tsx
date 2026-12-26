import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/js-tabs';
import { type ColorValue, Platform, useWindowDimensions } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { BottomTabButton, type TabIconName, TOP_NAV_FROM, TopNav } from '@/ui/top-nav';

const ICONS: Record<string, TabIconName> = {
  index: 'home',
  '(explore)': 'compass',
  '(map)': 'map',
  '(search)': 'search',
  profile: 'person-circle',
};

/**
 * The five tabs. On a phone, and in a phone-sized browser window, they're the
 * tab bar along the bottom. A wide browser window gets them as a bar across the
 * top instead (`TopNav`).
 */
export default function TabLayout() {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const web = Platform.OS === 'web';
  const top = web && width >= TOP_NAV_FROM;
  return (
    <Tabs
      tabBar={top ? (props) => <TopNav {...props} icons={ICONS} /> : undefined}
      screenOptions={{
        headerShown: false,
        tabBarPosition: top ? 'top' : 'bottom',
        tabBarButton: (props) => <BottomTabButton {...props} />,
        tabBarActiveTintColor: theme.text,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarLabelStyle: web ? WEB_LABEL : { fontWeight: '600' },
        // The browser's stock bar is a little too short for an icon over a label, and clipped the label's foot.
        tabBarStyle: web ? { height: 58 } : undefined,
      }}>
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: tabIcon('index') }} />
      <Tabs.Screen name="(explore)" options={{ title: 'Explore', tabBarIcon: tabIcon('(explore)') }} />
      <Tabs.Screen name="(map)" options={{ title: 'Map', tabBarIcon: tabIcon('(map)') }} />
      <Tabs.Screen name="(search)" options={{ title: 'Search', tabBarIcon: tabIcon('(search)') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: tabIcon('profile') }} />
    </Tabs>
  );
}

const WEB_LABEL = { fontWeight: '600', fontSize: 11, lineHeight: 15 } as const;

/** The tint colors above are strings, but tabs pass any ColorValue, which icons don't all take. */
function tabIcon(route: string) {
  return function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={ICONS[route]} color={typeof color === 'string' ? color : undefined} size={size} />;
  };
}
