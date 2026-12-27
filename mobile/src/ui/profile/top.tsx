// The top of the Profile tab, dark like Home's: who's signed in, over a faint
// picture of the wall, with the way into Settings.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Animated, StyleSheet, View } from 'react-native';

import { Difficulty, MaxContentWidth, Spacing } from '@/constants/theme';
import type { Profile } from '@/core/database';
import { IconButton } from '@/ui/components';
import { SHEET_OVERLAP } from '@/ui/home/hero';
import { Cover } from '@/ui/guide/media';
import { CLIP, Display, Headline, Fade, INK, NO_CLICK_FOCUS } from '@/ui/home/kit';
import { MotionPressable } from '@/ui/motion';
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
/** A number's tab: room above, the number, its label, then the gap and the underline under the label. */
const TAB_HEIGHT = Spacing.two + 26 + 16 + 7 + 3;
/** What the row of numbers adds to the band on a phone: the tabs, and room below them. */
const STATS_ROOM = Spacing.one + TAB_HEIGHT + Spacing.three;
/** The moderator badge's color. The band is dark in both themes, so it's one color. */
const MODERATOR = '#c9a7ff';
/** A number that's a to-do, in amber, readable on the dark band. */
const WARN = Difficulty[2].dark.text;

/** One number in the band, like "3 Walls edited", and the tab it picks. */
export interface BandStat<K extends string = string> {
  key: K;
  label: string;
  /** Undefined while it loads, or if it can't. */
  value: number | undefined;
  /** A to-do, drawn in amber. */
  warn?: boolean;
}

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
  moderator,
  stats,
  picked,
  onPick,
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
  /** Shows the Moderator badge and "Since <month year>", in place of `prompt` too. */
  moderator?: boolean;
  /** Numbers under the name on a phone, or between the name and the gear on a wide page. Each is a tab. */
  stats?: BandStat[];
  /** The key of the stat whose tab is picked. */
  picked?: string;
  onPick?: (key: string) => void;
  onAccount: () => void;
}) {
  const height = moderator ? (wide ? WIDE_BAND : PHONE_BAND + STATS_ROOM) : 250;
  return (
    <View style={[styles.band, { height }]}>
      {moderator ? (
        <>
          <WallCut width={width} height={height} picWidth={Math.max(width, 760)} focusX={0.3} focusY={0.4} style={styles.picture} />
          <Fade
            color={VIEWER_BACKGROUND}
            stops={[
              [0, 0.92],
              [0.6, 0.55],
              [1, 0.88],
            ]}
          />
        </>
      ) : <Cover kind="profile" />}
      <View style={[styles.row, wide ? styles.rowWide : styles.rowPhone, !moderator && styles.climber]}>
        <Avatar profile={profile} name={name} size={AVATAR} />
        <View style={styles.names}>
          <Display numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={styles.name}>
            {name}
          </Display>
          {moderator ? (
            <View style={styles.badgeRow}>
              <View style={styles.badge}>
                <Ionicons name="shield-checkmark" size={13} color={INK} />
                <AppText style={styles.badgeText}>Moderator</AppText>
              </View>
              {joined ? (
                <AppText numberOfLines={1} style={[styles.joined, styles.shrink]}>
                  Since {joined}
                </AppText>
              ) : null}
            </View>
          ) : prompt ? (
            <MotionPressable kind="link" role="link" onPress={onAccount} hitSlop={8}>
              <AppText style={styles.prompt}>{prompt}</AppText>
            </MotionPressable>
          ) : joined ? (
            <AppText style={styles.joined}>Joined {joined}</AppText>
          ) : null}
        </View>
        {stats && wide ? <Stats stats={stats} picked={picked} onPick={onPick} inline /> : null}
        <IconButton icon="settings-outline" label="Settings" onPress={onAccount} variant="glass" spin />
      </View>
      {!moderator ? <Headline style={styles.logTitle}>My logbook</Headline> : null}
      {stats && !wide ? <Stats stats={stats} picked={picked} onPick={onPick} /> : null}
    </View>
  );
}

/**
 * The numbers as tabs: tapping one picks what the sheet below shows. The
 * picked one is white with a bar under its label; the others fade back. A
 * dash stands for a number not known. Under the mouse, a number lifts and
 * pops, and a faded tab brightens with its bar peeking in.
 */
function Stats({
  stats,
  picked,
  onPick,
  inline,
}: {
  stats: BandStat[];
  picked?: string;
  onPick?: (key: string) => void;
  inline?: boolean;
}) {
  return (
    <View role="tablist" style={inline ? styles.statsInline : styles.stats}>
      {stats.map(({ key, label, value, warn }) => {
        const on = key === picked;
        return (
          <MotionPressable
            kind="custom"
            key={key}
            role="tab"
            aria-selected={on}
            accessibilityLabel={`${label}: ${value ?? 'not loaded'}`}
            onPress={() => onPick?.(key)}
            {...NO_CLICK_FOCUS}
            style={({ hovered }) => [inline ? styles.statInline : styles.stat, !on && (hovered ? styles.statOffHover : styles.statOff)]}>
            {({ by }) => (
              <>
                <Animated.View style={[styles.statValueBox, { transform: [{ translateY: by(-2) }, { scale: by(1.06, 1) }] }]}>
                  <Display style={[styles.statValue, warn && { color: WARN }]}>{value == null ? '–' : String(value)}</Display>
                </Animated.View>
                <View style={styles.statLabelBox}>
                  <AppText numberOfLines={1} style={[styles.statLabel, on && styles.statLabelOn]}>
                    {label}
                  </AppText>
                  {on ? (
                    <View style={[styles.underline, styles.underlineOn]} />
                  ) : (
                    <Animated.View style={[styles.underline, styles.underlinePeek, { opacity: by(0.5), transform: [{ scaleX: by(0.55) }] }]} />
                  )}
                </View>
              </>
            )}
          </MotionPressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  band: { backgroundColor: VIEWER_BACKGROUND, overflow: CLIP },
  picture: { position: 'absolute', top: 0, left: 0, opacity: 0.4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three - Spacing.half },
  rowPhone: { paddingTop: Spacing.two, paddingHorizontal: GUTTER },
  rowWide: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingHorizontal: GUTTER, height: '100%' },
  climber: { height: 'auto', paddingTop: Spacing.three },
  logTitle: { color: OnModel.text, paddingHorizontal: GUTTER, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', marginTop: 'auto', marginBottom: Spacing.five + Spacing.two },
  names: { flex: 1, minWidth: 0 },
  name: { color: OnModel.text, fontSize: 30, lineHeight: 34, letterSpacing: -1 },
  joined: { color: OnModel.muted, fontSize: 15, lineHeight: 20, marginTop: 1 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginTop: Spacing.one },
  badge: {
    height: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingLeft: Spacing.two - Spacing.half,
    paddingRight: Spacing.two,
    borderRadius: 11,
    backgroundColor: MODERATOR,
  },
  badgeText: { color: INK, fontSize: 13, lineHeight: 18, fontWeight: '700' },
  shrink: { flexShrink: 1, marginTop: 0 },
  stats: { flexDirection: 'row', paddingTop: Spacing.one, paddingHorizontal: GUTTER },
  statsInline: { flexDirection: 'row', marginRight: Spacing.three },
  // Each tab is TAB_HEIGHT tall, past the 56 a tap needs.
  stat: { flex: 1, minWidth: 0, height: TAB_HEIGHT, paddingTop: Spacing.two, cursor: 'pointer' },
  statInline: { height: TAB_HEIGHT, paddingTop: Spacing.two, paddingHorizontal: Spacing.three, cursor: 'pointer' },
  statOff: { opacity: 0.58 },
  statOffHover: { opacity: 0.86 },
  // Pops from its foot, so it grows up and right rather than out of its box.
  statValueBox: { alignSelf: 'flex-start', transformOrigin: 'left bottom' },
  statValue: { color: OnModel.text, fontSize: 22, lineHeight: 26, letterSpacing: -0.5, fontVariant: ['tabular-nums'] },
  // As wide as the label, so the underline is too.
  statLabelBox: { alignSelf: 'flex-start', maxWidth: '100%' },
  statLabel: { color: OnModel.muted, fontSize: 13, lineHeight: 16 },
  statLabelOn: { color: OnModel.text, fontWeight: '700' },
  underline: { height: 3, marginTop: 7, borderRadius: 2 },
  underlineOn: { backgroundColor: OnModel.text },
  // Hidden at rest: the hover grows it from the left.
  underlinePeek: { backgroundColor: OnModel.text, transformOrigin: 'left center' },
  prompt: { color: OnModel.text, fontSize: 15, lineHeight: 20, marginTop: 1, fontWeight: '600', textDecorationLine: 'underline' },
});
