import { Stack } from 'expo-router';

// Explore, Map and Search each get their own stack, sharing the area and route pages here.
// Each tab's own page is in its own folder, (explore), (map) or (search), so that a link
// to /map can only mean the Map tab. Shared pages opened from a link land in Explore.
export const unstable_settings = {
  explore: { anchor: 'explore' },
  map: { anchor: 'map' },
  search: { anchor: 'search' },
};

/** Every page draws its own top: a round Back button and its title, as on Home. */
export default function SharedLayout({ segment }: { segment: string }) {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {segment === '(search)' ? (
        <Stack.Screen name="search" options={{ title: 'Search' }} />
      ) : segment === '(map)' ? (
        <Stack.Screen name="map" options={{ title: 'Map' }} />
      ) : (
        <Stack.Screen name="explore" options={{ title: 'Explore' }} />
      )}
    </Stack>
  );
}
