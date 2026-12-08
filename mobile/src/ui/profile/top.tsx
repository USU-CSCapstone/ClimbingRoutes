// The top of the Profile tab, dark like Home's: who's signed in, over a faint
// picture of the wall, with the way into Settings.
import { Pressable, StyleSheet, View } from 'react-native';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import type { Profile } from '@/core/database';
import { IconButton } from '@/ui/components';
import { SHEET_OVERLAP } from '@/ui/home/hero';
import { CLIP, Display, Fade } from '@/ui/home/kit';
import { Avatar } from '@/ui/profile/avatar';
import { GUTTER } from '@/ui/profile/kit';
import { AppText } from '@/ui/text';
import { WallCut } from '@/ui/tips/art';
import { VIEWER_BACKGROUND } from '@/ui/wall/model-layer';
import { OnModel } from '@/ui/wall/parts';

const AVATAR = 56;
/** The band's height on a phone, including the part the page's rounded top rides over. */
export const PHONE_BAND = Spacing.two + AVATAR + Spacing.three + SHEET_OVERLAP;
const WIDE_BAND = AVATAR + 2 * Spacing.four;

/**
 * `name` is the username, or what stands in for one. `prompt` is shown under it
 * in place of the join date when the account still has to pick a username.
 */
export function ProfileTop({
  width,
  wide,
  profile,
  name,
  joined,
  prompt,
  onAccount,
}: {
  width: number;
  wide: boolean;
  /** For the picture: the photo, or the color behind the letter. Null until it has loaded. */
  profile: Profile | null;
  name: string;
  /** Like "October 2026". */
  joined: string | null;
  prompt?: string;
  onAccount: () => void;
}) {
  const height = wide ? WIDE_BAND : PHONE_BAND;
  return (
    <View style={[styles.band, { height }]}>
      <WallCut width={width} height={height} picWidth={Math.max(width, 760)} focusX={0.3} focusY={0.4} style={styles.picture} />
      <Fade
        color={VIEWER_BACKGROUND}
        stops={[
          [0, 0.92],
          [0.6, 0.55],
          [1, 0.88],
        ]}
      />
      <View style={[styles.row, wide ? styles.rowWide : styles.rowPhone]}>
        <Avatar profile={profile} name={name} size={AVATAR} />
        <View style={styles.names}>
          <Display numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={styles.name}>
            {name}
          </Display>
          {prompt ? (
            <Pressable role="link" onPress={onAccount} hitSlop={8}>
              <AppText style={styles.prompt}>{prompt}</AppText>
            </Pressable>
          ) : joined ? (
            <AppText style={styles.joined}>Joined {joined}</AppText>
          ) : null}
        </View>
        <IconButton icon="settings-outline" label="Settings" onPress={onAccount} variant="glass" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  band: { backgroundColor: VIEWER_BACKGROUND, overflow: CLIP },
  picture: { position: 'absolute', top: 0, left: 0, opacity: 0.4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three - Spacing.half },
  rowPhone: { paddingTop: Spacing.two, paddingHorizontal: GUTTER },
  rowWide: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: GUTTER, height: '100%' },
  names: { flex: 1, minWidth: 0 },
  name: { color: OnModel.text, fontSize: 30, lineHeight: 34, letterSpacing: -1 },
  joined: { color: OnModel.muted, fontSize: 15, lineHeight: 20, marginTop: 1 },
  prompt: { color: OnModel.text, fontSize: 15, lineHeight: 20, marginTop: 1, fontWeight: '600', textDecorationLine: 'underline' },
});
