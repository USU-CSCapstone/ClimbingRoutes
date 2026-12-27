import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { launchImageLibraryAsync } from 'expo-image-picker';
import { createContext, type ReactNode, useContext, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { G, Image as Rock, Polyline } from 'react-native-svg';

import { RELIEF } from '@/constants/relief';
import { Guide, Spacing } from '@/constants/theme';
import type { LatLng } from '@/core/types';
import { useTheme } from '@/hooks/use-theme';
import { FEATURED_ROUTES, FEATURED_WALL } from '@/ui/home/featured-wall';
import { CLIP, Fade } from '@/ui/kit';
import { AppText } from '@/ui/text';

export const CANYON = { uuid: '32936ad3-22c1-5762-94f8-24250037b960', name: 'Logan Canyon' };
export const TERRAIN = require('@/assets/images/logan-terrain.webp');
const EXPOSURE = require('@/assets/images/exposure.webp');
const LANDSCAPE = require('@/assets/images/canyon.webp');

type Photo = 'area' | 'guest';
type Photos = Partial<Record<Photo, string>>;
const PhotoContext = createContext<{ photos: Photos; set: (slot: Photo, uri?: string) => void } | null>(null);

/** Keep trial pictures out of the scan queue and the account's avatar. */
export function PhotoProvider({ children }: { children: ReactNode }) {
  const [photos, setPhotos] = useState<Photos>({});
  function set(slot: Photo, uri?: string) {
    setPhotos((prev) => ({ ...prev, [slot]: uri }));
  }
  return <PhotoContext.Provider value={{ photos, set }}>{children}</PhotoContext.Provider>;
}

export function usePhoto(slot: Photo) {
  const { photos, set } = useContext(PhotoContext)!;
  const [error, setError] = useState(false);
  async function choose() {
    setError(false);
    try {
      const result = await launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
      if (!result.canceled) set(slot, result.assets[0].uri);
    } catch {
      setError(true);
    }
  }
  return { custom: !!photos[slot], choose, reset: () => set(slot), error };
}

/** Location photos have their own framing. The headline stays live text. */
export function Cover({ kind }: { kind: 'home' | 'area' | 'guest' | 'profile' }) {
  const { photos } = useContext(PhotoContext)!;
  const uri = kind === 'profile' ? undefined : photos[kind === 'home' ? 'area' : kind];
  const landscape = kind === 'area';
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.back]}>
      <Image
        source={uri ? { uri } : landscape ? LANDSCAPE : EXPOSURE}
        contentFit="cover"
        contentPosition={uri || landscape ? 'center' : { left: '69%', top: kind === 'home' ? '31%' : '42%' }}
        style={StyleSheet.absoluteFill}
      />
      <Fade horizontal color={Guide.ink} stops={[[0, 0.68], [0.48, uri ? 0.58 : 0.26], [0.82, 0]]} />
      <Fade color={Guide.ink} stops={[[0, 0.05], [0.4, 0], [1, landscape ? 0.7 : 0.35]]} />
    </View>
  );
}

export function PhotoError() {
  return <AppText color="danger" type="small">Couldn’t open that picture. Try another photo.</AppText>;
}

export function hasRelief(location?: LatLng | null) {
  return !!location && location.lat >= RELIEF.south && location.lat <= RELIEF.north &&
    location.lng >= RELIEF.west && location.lng <= RELIEF.east;
}

/** Use the part of the local relief that contains this wall. Elsewhere show a plain pin. */
function Terrain({ location }: { location?: LatLng | null }) {
  const theme = useTheme();
  const x = location ? (location.lng - RELIEF.west) / (RELIEF.east - RELIEF.west) : -1;
  const y = location ? (RELIEF.north - location.lat) / (RELIEF.north - RELIEF.south) : -1;
  const local = hasRelief(location);
  return (
    <View style={[styles.terrain, { backgroundColor: local ? Guide.grades[0] : theme.backgroundElement }]}>
      {local ? <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}
        viewBox={[x * 1024 - 54, y * 1024 - 39, 108, 78].join(' ')} preserveAspectRatio="xMidYMid slice">
        <Rock href={TERRAIN} width={1024} height={1024} opacity={0.7} />
      </Svg> : null}
      <Ionicons name="location-outline" color={local ? Guide.ink : theme.accent} size={20} />
    </View>
  );
}

/** A still and traces keep WebGL out of scrolling lists. */
export function WallArt({ uuid, route, location, full }: { uuid: string; route?: string; location?: LatLng | null; full?: boolean }) {
  if (uuid !== FEATURED_WALL.uuid) return <Terrain location={location} />;
  const picked = FEATURED_ROUTES.find((r) => r.name === route);
  const center = picked?.points[Math.floor(picked.points.length / 2)];
  const crop = full ? [0, 0, 1040, 1000] : center ? [center[0] * 1500 - 200, center[1] * 1000 - 165, 400, 330] : [154, 68, 675, 886];
  return (
    <Svg width="100%" height="100%" viewBox={crop.join(' ')} preserveAspectRatio={full ? "xMidYMid meet" : "xMidYMid slice"}>
      <Rock href={FEATURED_WALL.plain} width={1500} height={1000} />
      {FEATURED_ROUTES.map((line, i) => {
        if (!full && route && line !== picked) return null;
        const points = line.points.map(([x, y]) => [x * 1500, y * 1000].join(',')).join(' ');
        return (
          <G key={line.name} opacity={full && picked && picked !== line ? 0.35 : 1}>
            <Polyline points={points} fill="none" stroke={Guide.ink} strokeWidth={19} />
            <Polyline points={points} fill="none" stroke={Guide.lines[i]} strokeWidth={10} />
          </G>
        );
      })}
    </Svg>
  );
}

export function Thumbnail({ uuid, route }: { uuid: string; route?: string }) {
  return (
    <View aria-hidden style={styles.thumb}>
      <WallArt uuid={uuid} route={route} />
    </View>
  );
}

const styles = StyleSheet.create({
  back: { backgroundColor: Guide.ink, overflow: CLIP },
  terrain: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: CLIP },
  thumb: { width: 78, height: 68, marginVertical: Spacing.two, borderRadius: Spacing.three - Spacing.half, overflow: CLIP, backgroundColor: Guide.ink },
});
