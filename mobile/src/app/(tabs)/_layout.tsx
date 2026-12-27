import { Tabs } from 'expo-router/js-tabs';

import { useGuideLayout } from '@/hooks/use-guide-layout';
import { PhotoProvider } from '@/ui/guide/media';
import { SearchProvider } from '@/ui/guide/search-field';
import { GuideNav } from '@/ui/top-nav';

export default function TabLayout() {
  const { wide } = useGuideLayout();
  return (
    <PhotoProvider>
      <SearchProvider>
        <Tabs tabBar={(props) => <GuideNav {...props} />} screenOptions={{ headerShown: false, tabBarPosition: wide ? 'top' : 'bottom' }}>
          <Tabs.Screen name="index" options={{ title: 'Home' }} />
          <Tabs.Screen name="(explore)" options={{ title: 'Explore' }} />
          <Tabs.Screen name="(map)" options={{ title: 'Navigate' }} />
          <Tabs.Screen name="(search)" options={{ title: 'Search' }} />
          <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
        </Tabs>
      </SearchProvider>
    </PhotoProvider>
  );
}
