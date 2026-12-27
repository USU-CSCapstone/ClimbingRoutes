import { Tabs } from 'expo-router/js-tabs';

import { PhotoProvider } from '@/ui/guide/media';
import { GuideNav } from '@/ui/top-nav';

export default function TabLayout() {
  return (
    <PhotoProvider>
      <Tabs tabBar={(props) => <GuideNav {...props} />} screenOptions={{ headerShown: false }}>
        <Tabs.Screen name="index" options={{ title: 'Home' }} />
        <Tabs.Screen name="(explore)" options={{ title: 'Explore' }} />
        <Tabs.Screen name="(map)" options={{ title: 'Navigate' }} />
        <Tabs.Screen name="(search)" options={{ title: 'Search' }} />
        <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
      </Tabs>
    </PhotoProvider>
  );
}
