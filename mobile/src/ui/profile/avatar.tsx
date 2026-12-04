import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import type { Profile } from '@/core/database';
import { DEFAULT_AVATAR_COLOR, useAvatarUrl } from '@/data/avatar';
import { Display, INK } from '@/ui/home/kit';

/**
 * An account's picture: its photo if it has one, otherwise the first letter of
 * its name on the color it picked. The letter also shows while a photo loads,
 * so the circle is never empty. `photo={false}` shows the letter regardless,
 * for previewing the color.
 */
export function Avatar({
  profile,
  name,
  size,
  photo = true,
}: {
  profile: Pick<Profile, 'avatar_path' | 'avatar_color'> | null | undefined;
  /** The username, or what stands in for one. */
  name: string;
  size: number;
  photo?: boolean;
}) {
  const url = useAvatarUrl(photo ? profile?.avatar_path : null);
  const round = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View style={[styles.circle, round, { backgroundColor: profile?.avatar_color ?? DEFAULT_AVATAR_COLOR }]}>
      <Display style={[styles.letter, { fontSize: Math.round(size * 0.46), lineHeight: Math.round(size * 0.56) }]}>
        {name.charAt(0).toUpperCase() || '?'}
      </Display>
      {url ? <Image source={{ uri: url }} contentFit="cover" accessibilityLabel="Your profile photo" style={[StyleSheet.absoluteFill, round]} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  letter: { color: INK },
});
