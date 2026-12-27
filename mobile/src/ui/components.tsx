// The app's building blocks, in Home's style: Manrope ExtraBold titles, soft sage
// cards, pill buttons, round icon buttons and rows with a leading tile.
import Ionicons from '@expo/vector-icons/Ionicons';
import { type Href, router, useNavigation } from 'expo-router';
import { type ComponentProps, Fragment, type ReactNode, useEffect, useState } from 'react';
import { ActivityIndicator, Animated, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Difficulty, MaxContentWidth, Spacing, TapTarget } from '@/constants/theme';
import { difficultyBand } from '@/core/grades';
import type { Crumb, Discipline, Grade } from '@/core/types';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { Display, NATIVE_DRIVER, OnModel, SectionTitle, useReduceMotion } from '@/ui/kit';
import { ROOT_AREA } from '@/core/config';
import { HoverShift, MotionPressable } from '@/ui/motion';
import { EXPLORE, useHrefs } from '@/ui/nav';
import { AppText } from '@/ui/text';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** Background of everything that opens in 3D, in both themes. Matches the 3D viewer. */
export const MODEL_DARK = '#1b1d21';

/** The page's big title, as on Home. */
export function PageTitle({ children, style }: { children: string; style?: StyleProp<ViewStyle> }) {
  return (
    <Display accessibilityRole="header" style={[styles.pageTitle, style]}>
      {children}
    </Display>
  );
}

/**
 * The top of a tab's own page, which has nowhere to go back to: its big title
 * right under the status bar. It stays put while the page scrolls under it.
 */
export function TabTitle({ children }: { children: string }) {
  const safe = useSafeAreaInsets();
  return (
    <View style={[styles.tabTitle, { paddingTop: safe.top + Spacing.three }]}>
      <PageTitle>{children}</PageTitle>
    </View>
  );
}

/** A section's title, with a short note at the end of the line, like "Walls in 3D … 2 walls" on Home. */
export function SectionHeader({ title, detail, style }: { title: string; detail?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.sectionHeader, style]}>
      <SectionTitle>{title}</SectionTitle>
      {detail ? (
        <AppText type="small" color="textSecondary">
          {detail}
        </AppText>
      ) : null}
    </View>
  );
}

/**
 * Short facts on one line, like "6 sport · 5.5 to 5.10a · 3 in 3D". They're plain
 * words rather than pills, so nobody takes them for buttons.
 */
export function Facts({ facts, style }: { facts: string[]; style?: StyleProp<ViewStyle> }) {
  if (!facts.length) return null;
  return (
    <AppText color="textSecondary" style={[styles.facts, style]}>
      {facts.join('  ·  ')}
    </AppText>
  );
}

/**
 * A pill button. Primary is the page's ink color, like Home's arrows; secondary is
 * soft gray, and onCard is the page's own color, for a button that sits on a gray
 * card. Accent follows the current theme.
 */
export function Button({
  label,
  icon,
  trailingIcon,
  onPress,
  variant = 'primary',
  size = 'large',
  disabled,
  busy,
  accessibilityLabel,
  style,
}: {
  label: string;
  icon?: IconName;
  trailingIcon?: IconName;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'onCard' | 'accent';
  size?: 'large' | 'small';
  disabled?: boolean;
  /** Working on it: a spinner in place of the icon, and not pressable. */
  busy?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  const colors = disabled
    ? disabledColors(theme)
    : {
        primary: { bg: theme.text, fg: theme.background },
        secondary: { bg: theme.backgroundElement, fg: theme.text },
        onCard: { bg: theme.background, fg: theme.text },
        accent: { bg: theme.accent, fg: theme.accentText },
      }[variant];
  const small = size === 'small';
  return (
    <MotionPressable
      kind={small ? 'choice' : 'button'}
      role="button"
      accessibilityLabel={accessibilityLabel ?? label}
      aria-busy={busy}
      disabled={disabled || busy}
      onPress={onPress}
      style={[styles.target, style]}>
      {({ hovered }) => (
        <View style={[styles.button, small && styles.buttonSmall, { backgroundColor: colors.bg }, hovered && styles.buttonHover]}>
          {busy ? (
            <ActivityIndicator size="small" color={colors.fg} />
          ) : icon ? (
            <HoverShift scale={1.12}>
              <Ionicons name={icon} size={small ? 17 : 20} color={colors.fg} />
            </HoverShift>
          ) : null}
          <AppText style={[styles.buttonText, small && styles.buttonTextSmall, { color: colors.fg }]}>
            {label}
          </AppText>
          {trailingIcon ? (
            <HoverShift x={4}>
              <Ionicons name={trailingIcon} size={small ? 15 : 17} color={colors.fg} />
            </HoverShift>
          ) : null}
        </View>
      )}
    </MotionPressable>
  );
}

/**
 * How a button that can't be pressed yet looks: grayed, with words that are
 * still easy to read. Fading the button instead left white words on mid-gray.
 */
export function disabledColors(theme: { border: string; textSecondary: string }) {
  return { bg: theme.border, fg: theme.textSecondary };
}

type IconButtonVariant = 'plain' | 'onCard' | 'raised' | 'glass';

/**
 * A round button with an icon. Plain sits on the page and onCard on a gray
 * card; raised floats over the map, and glass over a picture or the 3D model.
 */
export function IconButton({
  icon,
  label,
  onPress,
  variant = 'plain',
  size = 40,
  disabled,
  spin,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  variant?: IconButtonVariant;
  size?: number;
  disabled?: boolean;
  /** Reserved for the Settings gear. */
  spin?: boolean;
}) {
  const theme = useTheme();
  const colors = {
    plain: { bg: theme.backgroundElement, fg: theme.text },
    onCard: { bg: theme.background, fg: theme.text },
    raised: { bg: theme.background, fg: theme.text },
    glass: { bg: OnModel.background, fg: OnModel.text },
  }[variant];
  const glass = variant === 'glass';
  const nudge = icon.includes('back') ? -2.5 : icon.includes('forward') ? 2.5 : 0;
  return (
    <MotionPressable
      role="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      kind="icon"
      style={[styles.iconTarget, { width: Math.max(size, TapTarget) }]}>
      {({ by, hover, hovered }) => (
        <View
          style={[
            styles.iconButton,
            { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.bg },
            variant === 'raised' && styles.raised,
            hovered && [styles.buttonHover, glass ? styles.glassHover : { backgroundColor: theme.border }],
            disabled && { backgroundColor: theme.backgroundElement },
          ]}>
          <Animated.View
            style={{
              transform: spin
                ? [{ rotate: hover.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '150deg'] }) }]
                : [{ translateX: by(nudge) }],
            }}>
            <Ionicons name={icon} size={Math.round(size * 0.5)} color={disabled ? theme.textSecondary : colors.fg} />
          </Animated.View>
        </View>
      )}
    </MotionPressable>
  );
}

/** The app's one Back: a round chevron at the top left. */
export function BackButton({ onPress, variant }: { onPress: () => void; variant?: IconButtonVariant }) {
  return <IconButton icon="chevron-back" label="Back" onPress={onPress} variant={variant} />;
}

/** The app's one Close: a round × at the top right of whatever it closes. */
export function CloseButton({ onPress, label = 'Close', variant }: { onPress: () => void; label?: string; variant?: IconButtonVariant }) {
  return <IconButton icon="close" label={label} onPress={onPress} variant={variant} size={36} />;
}

/** A square with an icon that starts a row. Walls with a 3D model are dark, like everything that opens in 3D. */
export function IconTile({ icon, tone = 'plain', size = 44 }: { icon: IconName; tone?: 'plain' | 'model'; size?: number }) {
  const theme = useTheme();
  const dark = useColorScheme() === 'dark';
  const model = tone === 'model';
  return (
    <View
      style={[
        styles.tile,
        { width: size, height: size, borderRadius: Math.round(size * 0.3) },
        model
          ? [{ backgroundColor: MODEL_DARK }, dark && { borderWidth: 1, borderColor: theme.border }]
          : { backgroundColor: theme.backgroundElement },
      ]}>
      <Ionicons name={icon} size={Math.round(size * 0.48)} color={model ? '#FFFFFF' : theme.text} />
    </View>
  );
}

/**
 * A tappable row: an optional tile or badge, a title and a line under it, and
 * whatever goes at the end. Every row that opens a page ends in a chevron; one
 * that opens in place ends in an up or down arrow instead. Its divider starts
 * under the title, past the tile.
 */
export function LinkRow({
  href,
  onPress,
  leading,
  title,
  subtitle,
  trailing,
  chevron = 'forward',
  divider = true,
  accessibilityLabel,
  selected,
  dimmed,
}: {
  href?: Href;
  onPress?: () => void;
  leading?: ReactNode;
  title: string;
  subtitle?: string;
  trailing?: ReactNode;
  chevron?: 'forward' | 'down' | 'up' | 'none';
  /** The hairline under it, which a row on its own doesn't need. */
  divider?: boolean;
  accessibilityLabel?: string;
  selected?: boolean;
  /** Faded, for a route that doesn't match the filters but keeps its place. */
  dimmed?: boolean;
}) {
  const theme = useTheme();
  const opens = chevron === 'forward' || chevron === 'none';
  return (
    <MotionPressable
      kind="row"
      role={opens ? 'link' : 'button'}
      accessibilityLabel={accessibilityLabel}
      aria-selected={opens && selected ? true : undefined}
      aria-expanded={opens ? undefined : chevron === 'up'}
      onPress={onPress ?? (href ? () => router.push(href) : undefined)}
      style={({ hovered, pressed }) => [
        styles.row,
        hovered && { backgroundColor: theme.raised, borderRadius: 12 },
        (pressed || selected) && { backgroundColor: theme.backgroundElement },
      ]}>
      {leading ? <View style={[styles.rowLeading, dimmed && styles.faded]}>{leading}</View> : null}
      <View style={[styles.rowBody, divider && { borderBottomColor: theme.border, borderBottomWidth: StyleSheet.hairlineWidth }]}>
        <View style={[styles.rowText, dimmed && styles.faded]}>
          <AppText numberOfLines={2} style={styles.rowTitle}>
            {title}
          </AppText>
          {subtitle ? (
            <AppText numberOfLines={1} color="textSecondary" style={styles.rowSubtitle}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {trailing ? (
          <HoverShift x={chevron === 'none' ? 4 : 0} style={[styles.rowTrailing, dimmed && styles.faded]}>
            {trailing}
          </HoverShift>
        ) : null}
        {chevron === 'none' ? null : (
          <HoverShift x={chevron === 'forward' ? 4 : 0} y={chevron === 'up' ? -3 : chevron === 'down' ? 3 : 0}>
            <Ionicons name={`chevron-${chevron}`} size={18} color={theme.textSecondary} />
          </HoverShift>
        )}
      </View>
    </MotionPressable>
  );
}

/** A grade tinted by difficulty: green, blue, amber and red from easiest to hardest. */
export function GradePill({ grade, large }: { grade: Grade | null; large?: boolean }) {
  const theme = useTheme();
  const dark = useColorScheme() === 'dark';
  const band = difficultyBand(grade);
  const tint = band == null ? { bg: theme.backgroundElement, text: theme.text } : Difficulty[band][dark ? 'dark' : 'light'];
  return (
    <View style={[styles.grade, large && styles.gradeLarge, { backgroundColor: tint.bg }]}>
      <AppText style={[styles.gradeText, large && styles.gradeTextLarge, { color: tint.text }]}>{grade?.text ?? '?'}</AppText>
    </View>
  );
}

/** A route's place on its wall, counted from the left, like a guidebook topo. */
export function TopoNumber({ n }: { n: number }) {
  const theme = useTheme();
  return (
    <View style={[styles.topo, { borderColor: theme.textSecondary }]}>
      <AppText style={styles.topoText}>{n}</AppText>
    </View>
  );
}

/** Soft gray box, as on Home's tiles. */
export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  return <View style={[styles.card, { backgroundColor: theme.backgroundElement }, style]}>{children}</View>;
}

/** Facts as a grid of small tiles, two to a row. Pass only the ones that are known. */
export function StatGrid({ items }: { items: { label: string; value: string }[] }) {
  const theme = useTheme();
  if (!items.length) return null;
  return (
    <View style={styles.stats}>
      {items.map((item) => (
        <View key={item.label} style={[styles.stat, { backgroundColor: theme.backgroundElement }]}>
          <AppText color="textSecondary" style={styles.statLabel}>
            {item.label}
          </AppText>
          <AppText style={styles.statValue}>{item.value}</AppText>
        </View>
      ))}
    </View>
  );
}

/** A gray shape where something is still loading, which gently pulses. */
export function Skeleton({ width, height, radius = 8, style }: { width: number | `${number}%`; height: number; radius?: number; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  const reduce = useReduceMotion();
  const [pulse] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (reduce !== false) return pulse.setValue(1);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.45, duration: 700, useNativeDriver: NATIVE_DRIVER }),
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: NATIVE_DRIVER }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reduce]);
  return (
    <Animated.View
      aria-hidden
      style={[{ width, height, borderRadius: radius, backgroundColor: theme.backgroundElement, opacity: pulse }, style]}
    />
  );
}

/**
 * Rows of gray shapes standing in for a list that's loading. They sit exactly
 * where the real rows will, so nothing jumps when the list arrives.
 */
export function SkeletonRows({ count = 6, tile = true }: { count?: number; tile?: boolean }) {
  return (
    <View accessibilityLabel="Loading">
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={styles.skeletonRow}>
          {tile ? <Skeleton width={44} height={44} radius={13} /> : null}
          <View style={styles.skeletonText}>
            <Skeleton width={`${60 - ((i * 13) % 25)}%`} height={16} />
            <Skeleton width={`${34 - ((i * 7) % 12)}%`} height={12} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** A whole page loading: its title, a line of facts, then rows. */
export function Loading() {
  return (
    <View accessibilityLabel="Loading" style={styles.loadingPage}>
      <View style={styles.loadingTop}>
        <Skeleton width="62%" height={34} radius={10} />
        <Skeleton width="44%" height={16} />
      </View>
      <SkeletonRows />
    </View>
  );
}

/** An icon in a soft circle, a title and a line of help, centered: for empty, error and not-found pages. */
export function Message({
  title,
  detail,
  icon = 'information-circle-outline',
  action,
  onRetry,
  retrying,
}: {
  title: string;
  detail?: string;
  icon?: IconName;
  action?: ReactNode;
  onRetry?: () => void;
  retrying?: boolean;
}) {
  const theme = useTheme();
  return (
    <View style={styles.center}>
      <View style={[styles.messageIcon, { backgroundColor: theme.backgroundElement }]}>
        <Ionicons name={icon} size={28} color={theme.accent} />
      </View>
      <Display style={styles.messageTitle}>{title}</Display>
      {detail ? (
        <AppText color="textSecondary" style={styles.messageDetail}>
          {detail}
        </AppText>
      ) : null}
      {action ? <View style={styles.messageAction}>{action}</View> : null}
      {onRetry ? <Button label={retrying ? 'Trying…' : 'Try again'} busy={retrying} icon="refresh" onPress={onRetry} size="small" /> : null}
    </View>
  );
}

export function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Display style={styles.sectionLabel}>{label}</Display>
      {children}
    </View>
  );
}

/** The room a chevron and the gaps either side of it take between two crumbs. */
const CRUMB_STEP = 12 + 2 * 6;
/** The room "…" and the chevron after it take. */
const CRUMB_MORE = 16 + CRUMB_STEP;

/**
 * The way back up the hierarchy, on one line. When it's too long for the line,
 * the nearest levels are kept whole and "…" stands in for the rest, so no name
 * is ever cut mid-word. Tapping "…" shows the whole path. `endsAtWall` when the
 * last crumb is a wall, as on a route's page.
 */
export function Breadcrumb({ path, endsAtWall }: { path: Crumb[]; endsAtWall?: boolean }) {
  const hrefs = useHrefs();
  const theme = useTheme();
  const navigation = useNavigation();
  const [room, setRoom] = useState(0);
  const [widths, setWidths] = useState<Record<string, number>>({});
  const [whole, setWhole] = useState(false);
  if (!path.length) return null;

  // Each name is measured once, out of sight, to find how many of the last ones fit.
  const measured = room > 0 && path.every((c) => widths[c.uuid] != null);
  let first = 0;
  if (measured && !whole) {
    const fits = (from: number) => {
      const names = path.slice(from).reduce((sum, c) => sum + widths[c.uuid], 0);
      return names + (path.length - from - 1) * CRUMB_STEP + (from > 0 ? CRUMB_MORE : 0) <= room;
    };
    while (first < path.length - 1 && !fits(first)) first += 1;
  }
  const chevron = <Ionicons name="chevron-forward" size={12} color={theme.textSecondary} />;
  const shown = path.slice(first);

  /**
   * Going up to a page that's already under this one steps back to it, so Back
   * from there doesn't lead down again. Anywhere else, it opens as a new page.
   */
  function open(crumb: Crumb, isWall: boolean) {
    if (isWall) return router.push(hrefs.wall(crumb.uuid));
    const root = crumb.uuid === ROOT_AREA.uuid;
    const state = navigation.getState();
    const under = state?.routes.slice(0, state.index) ?? [];
    const at = under.findLastIndex((r) =>
      root ? r.name === 'explore' : r.name === 'area/[id]' && (r.params as { id?: string } | undefined)?.id === crumb.uuid,
    );
    if (state && at >= 0) router.dismiss(state.index - at);
    // The USA is Explore itself, which may be another tab.
    else if (root) router.navigate(EXPLORE);
    else router.push(hrefs.area(crumb.uuid));
  }

  return (
    <View style={styles.crumbFrame}>
      <View aria-hidden pointerEvents="none" style={styles.crumbMeasure}>
        {path.map((c) => (
          <AppText
            key={c.uuid}
            onLayout={(e) => {
              const width = Math.ceil(e.nativeEvent.layout.width);
              setWidths((known) => (known[c.uuid] === width ? known : { ...known, [c.uuid]: width }));
            }}
            style={styles.crumbText}>
            {c.name}
          </AppText>
        ))}
      </View>
      <View
        onLayout={(e) => setRoom(e.nativeEvent.layout.width)}
        style={[styles.crumbs, whole && styles.crumbsOpen, !measured && styles.unseen]}>
        {first > 0 ? (
          <>
            <MotionPressable kind="link" role="button" accessibilityLabel="Show the whole path" onPress={() => setWhole(true)} style={styles.crumbTarget}>
              <AppText color="textSecondary" style={styles.crumbText}>
                …
              </AppText>
            </MotionPressable>
            {chevron}
          </>
        ) : null}
        {shown.map((c, i) => (
          <Fragment key={c.uuid}>
            {i > 0 ? chevron : null}
            {/* The last name gives way if even it is too long for the line. */}
            <MotionPressable
              kind="link"
              role="link"
              onPress={() => open(c, Boolean(endsAtWall) && first + i === path.length - 1)}
              style={[styles.crumbTarget, i === shown.length - 1 && !whole && styles.crumbLast]}>
              {({ pressed }) => (
                <AppText numberOfLines={whole ? undefined : 1} color="textSecondary" style={[styles.crumbText, pressed && { color: theme.text }]}>
                  {c.name}
                </AppText>
              )}
            </MotionPressable>
          </Fragment>
        ))}
      </View>
    </View>
  );
}

/** Text longer than this starts folded. */
const LONG_TEXT = 240;

/** A long passage, like an area's description, folded to a few lines until More is tapped. */
export function LongText({ text, lines = 4 }: { text: string; lines?: number }) {
  const long = text.length > LONG_TEXT;
  const [open, setOpen] = useState(false);
  if (!long) return <AppText style={styles.longText}>{text}</AppText>;
  return (
    <MotionPressable kind="link" aria-expanded={open} onPress={() => setOpen((o) => !o)} role="button">
      <AppText numberOfLines={!open ? lines : undefined} style={styles.longText}>
        {text}
      </AppText>
      <HoverShift x={4}>
        <AppText color="accent" style={styles.more}>
          {open ? 'Less' : 'More'}
        </AppText>
      </HoverShift>
    </MotionPressable>
  );
}

/** Where the route data comes from, in the same words wherever it's said. */
export function Credit({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <AppText type="small" color="textSecondary" style={style}>
      Route data from OpenBeta
    </AppText>
  );
}

/**
 * The one way to the photo tips page, wherever it's offered. `from` tells the
 * page where it was opened, so its last card can lead back there.
 */
export function PhotoTipsButton({ from, onCard }: { from?: 'upload'; onCard?: boolean }) {
  return (
    <Button
      label="Photo tips"
      icon="bulb-outline"
      variant={onCard ? 'onCard' : 'secondary'}
      size="small"
      onPress={() => router.push(from ? { pathname: '/photo-tips', params: { from } } : '/photo-tips')}
    />
  );
}

const DISCIPLINE_LABELS: Record<Discipline, string> = {
  sport: 'Sport',
  trad: 'Trad',
  tr: 'Top rope',
  boulder: 'Boulder',
  alpine: 'Alpine',
  ice: 'Ice',
  mixed: 'Mixed',
  aid: 'Aid',
  dws: 'Deep water solo',
  snow: 'Snow',
};

export function climbCount(n: number): string {
  return n === 1 ? '1 route' : `${n.toLocaleString()} routes`;
}

/** "1 wall", "3 walls". */
export function count(n: number, noun: string): string {
  return `${n.toLocaleString()} ${noun}${n === 1 ? '' : 's'}`;
}

export function disciplineText(disciplines: Discipline[]): string {
  return disciplines.map((d) => DISCIPLINE_LABELS[d]).join(', ');
}

export function disciplineLabel(discipline: Discipline): string {
  return DISCIPLINE_LABELS[discipline];
}

/** Page content keeps to a readable width on wide screens. */
export const contentWidth: ViewStyle = { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' };

const styles = StyleSheet.create({
  pageTitle: { fontSize: 34, lineHeight: 40, letterSpacing: -1 },
  tabTitle: { ...contentWidth, paddingHorizontal: Spacing.three, paddingBottom: Spacing.one },
  sectionHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: Spacing.two },
  facts: { fontSize: 15.5, lineHeight: 21, fontWeight: '600' },
  target: { minHeight: TapTarget, justifyContent: 'center', borderRadius: TapTarget / 2 },
  button: {
    minHeight: TapTarget,
    paddingVertical: Spacing.two,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four - Spacing.one,
    borderRadius: 26,
  },
  buttonHover: { boxShadow: '0 4px 12px rgba(0, 0, 0, 0.18)' },
  buttonSmall: { minHeight: 40, borderRadius: 20, paddingHorizontal: Spacing.three, gap: 6 },
  buttonText: { flexShrink: 1, textAlign: 'center', fontSize: 16.5, lineHeight: 21, fontWeight: '700' },
  buttonTextSmall: { fontSize: 14.5, lineHeight: 19 },
  faded: { opacity: 0.4 },
  iconTarget: { minWidth: TapTarget, minHeight: TapTarget, alignItems: 'center', justifyContent: 'center', borderRadius: TapTarget / 2 },
  iconButton: { alignItems: 'center', justifyContent: 'center' },
  raised: { boxShadow: '0 2px 10px rgba(0, 0, 0, 0.18)' },
  glassHover: { backgroundColor: 'rgba(48, 50, 56, 0.92)' },
  tile: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: Spacing.three },
  rowLeading: { marginRight: 14 },
  rowBody: {
    flex: 1,
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + Spacing.half,
    paddingVertical: Spacing.two + Spacing.half,
    paddingRight: Spacing.three,
  },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 18, lineHeight: 24, fontWeight: '700', letterSpacing: -0.35 },
  rowSubtitle: { fontSize: 14.5, lineHeight: 19 },
  rowTrailing: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  grade: { minWidth: 52, paddingHorizontal: Spacing.two, paddingVertical: 3, borderRadius: 8, alignItems: 'center' },
  gradeLarge: { minWidth: 64, paddingHorizontal: Spacing.three - Spacing.one, paddingVertical: 6, borderRadius: 10 },
  gradeText: { fontSize: 15, lineHeight: 20, fontWeight: '700', fontVariant: ['tabular-nums'] },
  gradeTextLarge: { fontSize: 19, lineHeight: 24 },
  topo: { width: 32, height: 32, borderRadius: 16, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  topoText: { fontSize: 14, lineHeight: 18, fontWeight: '800', fontVariant: ['tabular-nums'] },
  card: { borderRadius: 24, padding: Spacing.three },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  stat: { flexGrow: 1, flexBasis: '45%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: Spacing.three - Spacing.one, gap: 2 },
  statLabel: { fontSize: 13.5, lineHeight: 17 },
  statValue: { fontSize: 17, lineHeight: 22, fontWeight: '700' },
  // The same inset, tile and height as a real row.
  skeletonRow: { height: 68, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: Spacing.three },
  skeletonText: { flex: 1, gap: Spacing.two },
  loadingPage: { ...contentWidth, paddingTop: Spacing.three },
  loadingTop: { paddingHorizontal: Spacing.three, gap: Spacing.three - Spacing.one, marginBottom: Spacing.three },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.five, gap: Spacing.two },
  messageIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.two },
  messageTitle: { fontSize: 22, lineHeight: 27, letterSpacing: -0.5, textAlign: 'center' },
  messageDetail: { fontSize: 16, lineHeight: 22, textAlign: 'center', maxWidth: 360 },
  messageAction: { marginTop: Spacing.three },
  section: { gap: Spacing.two },
  sectionLabel: { fontSize: 19, lineHeight: 24, letterSpacing: -0.4 },
  crumbFrame: { overflow: 'hidden' },
  // Wide enough that no name wraps or shrinks while it's measured.
  crumbMeasure: { position: 'absolute', top: 0, left: 0, width: 4000, flexDirection: 'row', alignItems: 'flex-start', opacity: 0 },
  crumbs: { flexDirection: 'row', alignItems: 'center', columnGap: 6 },
  crumbsOpen: { flexWrap: 'wrap' },
  crumbTarget: { minHeight: TapTarget, justifyContent: 'center' },
  crumbLast: { flexShrink: 1 },
  crumbText: { fontSize: 14.5, lineHeight: 20, fontWeight: '600' },
  unseen: { opacity: 0 },
  longText: { fontSize: 16, lineHeight: 23 },
  more: { fontSize: 15, lineHeight: 20, fontWeight: '600', marginTop: Spacing.one },
});
