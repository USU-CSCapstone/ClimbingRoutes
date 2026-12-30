import { Tabs } from 'expo-router/js-tabs';
import { useState } from 'react';

import { useGuideLayout } from '@/hooks/use-guide-layout';
import { SearchProvider } from '@/ui/guide/search-field';
import { MapSheetVisibility } from '@/ui/nav';
import { GuideNav } from '@/ui/top-nav';

export default function TabLayout() {
  const { wide } = useGuideLayout();
  const [mapSheet, setMapSheet] = useState(false);
  return (
    <SearchProvider>
      <MapSheetVisibility.Provider value={setMapSheet}>
        <Tabs tabBar={(props) => mapSheet && !wide ? null : <GuideNav {...props} />}
          screenOptions={{ headerShown: false, tabBarPosition: wide ? 'top' : 'bottom' }}>
          <Tabs.Screen name="index" options={{ title: 'Home' }} />
          <Tabs.Screen name="(explore)" options={{ title: 'Explore' }} />
          <Tabs.Screen name="(map)" options={{ title: 'Navigate' }} />
          <Tabs.Screen name="(search)" options={{ title: 'Search' }} />
          <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
        </Tabs>
      </MapSheetVisibility.Provider>
    </SearchProvider>
  );
}
