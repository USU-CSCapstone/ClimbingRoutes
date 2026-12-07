import { Stack } from 'expo-router';

// Explore, Map and Search each get their own stack, sharing the area, wall and route pages.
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
