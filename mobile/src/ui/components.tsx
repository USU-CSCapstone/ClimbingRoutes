// The app's building blocks, in Home's style: Inter ExtraBold titles, soft gray
// cards and chips, pill buttons, round icon buttons and rows with a leading tile.
import Ionicons from '@expo/vector-icons/Ionicons';
import { type Href, Link, router } from 'expo-router';
import { type ComponentProps, type ComponentRef, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  ScrollView,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { Difficulty, MaxContentWidth, Spacing } from '@/constants/theme';
import { difficultyBand } from '@/core/grades';
import type { Crumb, Discipline, Grade, Uuid } from '@/core/types';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { Display, NATIVE_DRIVER, Pressy, SectionTitle, useReduceMotion } from '@/ui/kit';
import { MotionPressable, PRESS } from '@/ui/motion';
import { useHrefs, wallHref } from '@/ui/nav';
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

/** A small fact in a gray pill, like "6 sport" or "5.5 to 5.10a". */
export function Chip({ label, icon, tone = 'plain' }: { label: string; icon?: IconName; tone?: 'plain' | 'model' }) {
  const theme = useTheme();
  const model = tone === 'model';
  return (
    <View style={[styles.chip, { backgroundColor: model ? MODEL_DARK : theme.backgroundElement }]}>
      {icon ? <Ionicons name={icon} size={14} color={model ? '#FFFFFF' : theme.text} /> : null}
      <AppText style={[styles.chipText, model && styles.onDark]}>{label}</AppText>
    </View>
  );
}

export function Chips({ labels, style }: { labels: string[]; style?: StyleProp<ViewStyle> }) {
  if (!labels.length) return null;
  return (
    <View style={[styles.chips, style]}>
      {labels.map((label) => (
        <Chip key={label} label={label} />
      ))}
    </View>
  );
}

/**
 * A pill button. Primary is the page's ink color, like Home's arrows; secondary is
 * soft gray; accent is the app's blue, for the one thing a page is for.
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
  variant?: 'primary' | 'secondary' | 'accent';
  size?: 'large' | 'small';
  disabled?: boolean;
  /** Working on it: a spinner in place of the icon, and not pressable. */
  busy?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  const colors = {
    primary: { bg: theme.text, fg: theme.background },
    secondary: { bg: theme.backgroundElement, fg: theme.text },
    accent: { bg: theme.accent, fg: theme.accentText },
  }[variant];
  const small = size === 'small';
  return (
    <Pressy
      role="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      hitSlop={4}
      style={[styles.button, small && styles.buttonSmall, { backgroundColor: colors.bg }, disabled && styles.disabled, style]}>
      {busy ? (
        <ActivityIndicator size="small" color={colors.fg} />
      ) : icon ? (
        <Ionicons name={icon} size={small ? 17 : 20} color={colors.fg} />
      ) : null}
      <AppText numberOfLines={1} style={[styles.buttonText, small && styles.buttonTextSmall, { color: colors.fg }]}>
        {label}
      </AppText>
      {trailingIcon ? <Ionicons name={trailingIcon} size={small ? 15 : 17} color={colors.fg} /> : null}
    </Pressy>
  );
}

/** A round button with an icon. Raised floats over the map; plain sits on the page. */
export function IconButton({
  icon,
  label,
  onPress,
  variant = 'plain',
  size = 40,
  lively,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  variant?: 'plain' | 'raised';
  size?: number;
  /**
   * On the web it grows under the mouse with a soft shadow, and the icon
   * nudges the way it points (left for Back), as on the moderator's Settings.
   * Off elsewhere.
   */
  lively?: boolean;
}) {
  const theme = useTheme();
  const look = variant === 'raised' ? [styles.raised, { backgroundColor: theme.background }] : { backgroundColor: theme.backgroundElement };
  if (lively) {
    return (
      <MotionPressable
        role="button"
        accessibilityLabel={label}
        onPress={onPress}
        hitSlop={8}
        press={PRESS.round}
        grow={1.1}
        shadow="0 4px 12px rgba(0, 0, 0, 0.14)"
        radius={size / 2}
        style={({ hovered }) => [
          styles.iconButton,
          { width: size, height: size, borderRadius: size / 2 },
          look,
          // The border color, part see-through: a shade darker than the button's own grey.
          hovered && variant === 'plain' && { backgroundColor: `${theme.border}8C` },
        ]}>
        {({ by }) => (
          <Animated.View style={{ transform: [{ translateX: by(icon.includes('back') ? -2.5 : 2.5) }] }}>
            <Ionicons name={icon} size={Math.round(size * 0.5)} color={theme.text} />
          </Animated.View>
        )}
      </MotionPressable>
    );
  }
  return (
    <Pressy
      role="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={[styles.iconButton, { width: size, height: size, borderRadius: size / 2 }, look]}>
      <Ionicons name={icon} size={Math.round(size * 0.5)} color={theme.text} />
    </Pressy>
  );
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
 * whatever goes at the end. Its divider starts under the title, past the tile.
 */
export function LinkRow({
  href,
  onPress,
  leading,
  title,
  subtitle,
  trailing,
  chevron = !trailing,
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
  chevron?: boolean;
  /** The hairline under it, which a row on its own doesn't need. */
  divider?: boolean;
  accessibilityLabel?: string;
  selected?: boolean;
  /** Faded, for a route that doesn't match the filters but keeps its place. */
  dimmed?: boolean;
}) {
  const theme = useTheme();
  return (
    // A plain Pressable rather than <Link asChild>: on the web the link wrapper drops the row's layout.
    <Pressable
      role="link"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={selected ? { selected } : undefined}
      onPress={onPress ?? (href ? () => router.push(href) : undefined)}
      style={({ pressed }) => [styles.row, (pressed || selected) && { backgroundColor: theme.backgroundElement }]}>
      {leading ? <View style={[styles.rowLeading, dimmed && styles.dimmed]}>{leading}</View> : null}
      <View style={[styles.rowBody, divider && { borderBottomColor: theme.border, borderBottomWidth: StyleSheet.hairlineWidth }]}>
        <View style={[styles.rowText, dimmed && styles.dimmed]}>
          <AppText numberOfLines={2} style={styles.rowTitle}>
            {title}
          </AppText>
          {subtitle ? (
            <AppText numberOfLines={1} color="textSecondary" style={styles.rowSubtitle}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {trailing ? <View style={[styles.rowTrailing, dimmed && styles.dimmed]}>{trailing}</View> : null}
        {chevron ? <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} /> : null}
      </View>
    </Pressable>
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

/** The old name for the grade pill. */
export const GradeBadge = GradePill;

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
    if (reduce !== false) return;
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

/** Rows of gray shapes standing in for a list that's loading. */
export function SkeletonRows({ count = 6, tile = true }: { count?: number; tile?: boolean }) {
  return (
    <View accessibilityLabel="Loading" style={styles.skeletonRows}>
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

/** A whole page loading: its title, a line of chips, then rows. */
export function Loading() {
  return (
    <View accessibilityLabel="Loading" style={styles.loadingPage}>
      <Skeleton width="62%" height={34} radius={10} />
      <View style={styles.skeletonChips}>
        <Skeleton width={84} height={30} radius={15} />
        <Skeleton width={104} height={30} radius={15} />
      </View>
      <SkeletonRows />
    </View>
  );
}

/** A small spinner, for the rare wait that has no shape to show. */
export function Spinner() {
  const theme = useTheme();
  return (
    <View style={styles.center}>
      <ActivityIndicator color={theme.textSecondary} />
    </View>
  );
}

/** An icon in a soft circle, a title and a line of help, centered: for empty, error and not-found pages. */
export function Message({
  title,
  detail,
  icon = 'information-circle-outline',
  action,
}: {
  title: string;
  detail?: string;
  icon?: IconName;
  action?: ReactNode;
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

/**
 * The way back up the hierarchy, on one line that scrolls sideways and starts
 * scrolled to its end, nearest the page. `endsAtWall` when the last crumb is a
 * wall, as on a route's page.
 */
export function Breadcrumb({ path, endsAtWall }: { path: Crumb[]; endsAtWall?: boolean }) {
  const hrefs = useHrefs();
  const theme = useTheme();
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  if (!path.length) return null;
  return (
    <View style={styles.crumbScroller}>
      <ScrollView
        ref={scroller}
        horizontal
        showsHorizontalScrollIndicator={false}
        onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: false })}
        contentContainerStyle={styles.crumbs}>
        {path.map((c, i) => (
          <View key={c.uuid} style={styles.crumb}>
            {i > 0 ? <Ionicons name="chevron-forward" size={12} color={theme.textSecondary} /> : null}
            <Link href={hrefs.area(c.uuid, endsAtWall && i === path.length - 1)} asChild>
              <Pressable hitSlop={8}>
                {({ pressed }) => (
                  <AppText color="textSecondary" style={[styles.crumbText, pressed && { color: theme.text }]}>
                    {c.name}
                  </AppText>
                )}
              </Pressable>
            </Link>
          </View>
        ))}
      </ScrollView>
      <EdgeFade color={theme.background} />
    </View>
  );
}

/** The page's color fading out over the left edge, so text scrolled under it doesn't end mid-letter. */
function EdgeFade({ color }: { color: string }) {
  // Gradient ids are global on the web, so each fade needs its own.
  const id = useId();
  return (
    <Svg pointerEvents="none" width={EDGE_FADE} height="100%" style={styles.edgeFade}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0.35" stopColor={color} stopOpacity={1} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

const EDGE_FADE = Spacing.four;

/** Opens a wall's 3D model, with one of its routes picked if given. */
export function WallLink({ wallUuid, route, label }: { wallUuid: Uuid; route?: Uuid; label: string }) {
  return <Button label={label} icon="cube-outline" onPress={() => router.push(wallHref(wallUuid, route))} />;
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
  sectionHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two - Spacing.half },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 30, paddingHorizontal: 12, borderRadius: 15 },
  chipText: { fontSize: 14, lineHeight: 18, fontWeight: '600' },
  onDark: { color: '#FFFFFF' },
  button: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four - Spacing.one,
    borderRadius: 26,
  },
  buttonSmall: { height: 40, borderRadius: 20, paddingHorizontal: Spacing.three, gap: 6 },
  buttonText: { fontSize: 16.5, lineHeight: 21, fontWeight: '700' },
  buttonTextSmall: { fontSize: 14.5, lineHeight: 19 },
  disabled: { opacity: 0.4 },
  iconButton: { alignItems: 'center', justifyContent: 'center' },
  raised: { boxShadow: '0 2px 10px rgba(0, 0, 0, 0.18)' },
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
  rowTitle: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  rowSubtitle: { fontSize: 14.5, lineHeight: 19 },
  rowTrailing: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  dimmed: { opacity: 0.4 },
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
  skeletonRows: { paddingTop: Spacing.two },
  skeletonRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: Spacing.three, paddingVertical: 14 },
  skeletonText: { flex: 1, gap: Spacing.two },
  skeletonChips: { flexDirection: 'row', gap: Spacing.two, marginTop: Spacing.three, marginBottom: Spacing.two },
  loadingPage: { ...{ width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' }, paddingTop: Spacing.three, paddingHorizontal: Spacing.three },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.five, gap: Spacing.two },
  messageIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.two },
  messageTitle: { fontSize: 22, lineHeight: 27, letterSpacing: -0.5, textAlign: 'center' },
  messageDetail: { fontSize: 16, lineHeight: 22, textAlign: 'center', maxWidth: 360 },
  messageAction: { marginTop: Spacing.three },
  section: { gap: Spacing.two },
  sectionLabel: { fontSize: 19, lineHeight: 24, letterSpacing: -0.4 },
  crumbScroller: { marginHorizontal: -Spacing.three },
  edgeFade: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  crumbs: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.three, gap: 6 },
  crumb: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  crumbText: { fontSize: 14.5, lineHeight: 20, fontWeight: '600' },
});
