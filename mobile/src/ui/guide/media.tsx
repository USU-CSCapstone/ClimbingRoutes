import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { launchImageLibraryAsync } from 'expo-image-picker';
import { createContext, type ReactNode, useContext, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { G, Image as Rock, Polyline } from 'react-native-svg';

import { Guide, Spacing } from '@/constants/theme';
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
        contentPosition={uri || landscape ? 'center' : { left: '69%', top: '32%' }}
        style={StyleSheet.absoluteFill}
      />
      <Fade horizontal color={Guide.ink} stops={[[0, 0.68], [0.48, uri ? 0.58 : 0.26], [0.82, 0]]} />
      <Fade color={Guide.ink} stops={[[0, 0.44], [0.4, 0], [1, 0.72]]} />
    </View>
  );
}

export function PhotoError() {
  return <AppText color="danger" type="small">Couldn’t open that picture. Try another photo.</AppText>;
}

/** The same camera crop and traces as the interactive Home wall, without loading a GLB in each row. */
export function WallArt({ uuid, route }: { uuid: string; route?: string }) {
  if (uuid !== FEATURED_WALL.uuid) {
    return (
      <View style={styles.terrain}>
        <Image source={TERRAIN} style={StyleSheet.absoluteFill} contentFit="cover" />
        <Ionicons name="location" color={Guide.ink} size={28} />
      </View>
    );
  }
  const picked = FEATURED_ROUTES.find((r) => r.name === route);
  const center = picked?.points[Math.floor(picked.points.length / 2)];
  const crop = center ? [center[0] * 1500 - 200, center[1] * 1000 - 165, 400, 330] : [154, 68, 675, 886];
  return (
    <Svg width="100%" height="100%" viewBox={crop.join(' ')} preserveAspectRatio="xMidYMid slice">
      <Rock href={FEATURED_WALL.plain} width={1500} height={1000} />
      {FEATURED_ROUTES.map((line, i) => {
        if (route && line !== picked) return null;
        const points = line.points.map(([x, y]) => [x * 1500, y * 1000].join(',')).join(' ');
        return (
          <G key={line.name}>
            <Polyline points={points} fill="none" stroke={Guide.ink} strokeWidth={19} />
            <Polyline points={points} fill="none" stroke={picked || i === 1 ? Guide.lime : Guide.white} strokeWidth={10} />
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
  terrain: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Guide.grades[0] },
  thumb: { width: 78, height: 68, marginVertical: Spacing.two, borderRadius: Spacing.three - Spacing.half, overflow: CLIP, backgroundColor: Guide.ink },
});
