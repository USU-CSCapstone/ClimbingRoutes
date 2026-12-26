import Ionicons from '@expo/vector-icons/Ionicons';
import { type ComponentProps, useState } from 'react';
import { ActivityIndicator, type GestureResponderEvent, ScrollView, StyleSheet, View } from 'react-native';

import { Difficulty, Spacing, TapTarget } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { PageTitle } from '@/ui/components';
import { sliderKeys } from '@/ui/control-keys';
import { MotionPressable, usePointerHover } from '@/ui/motion';
import { Toggle } from '@/ui/settings/kit';
import { AppText } from '@/ui/text';
import { type CleanUpInfo, type CleanUpState, type CleanUpSummary, type CropSide, type CropTrims, MAX_CROP_TRIM } from '@/viewer/types';

/** The most a crop slider trims off its side, in percent. */
const MAX_TRIM = Math.round(MAX_CROP_TRIM * 100);
const NO_TRIM: CropTrims = { left: 0, right: 0, bottom: 0, top: 0, front: 0, back: 0 };
/** The sliders, in the order they're laid out, two to a row. */
const SIDES: { side: CropSide; label: string }[] = [
  { side: 'left', label: 'Left' },
  { side: 'right', label: 'Right' },
  { side: 'bottom', label: 'Bottom' },
  { side: 'top', label: 'Top' },
  { side: 'front', label: 'Front' },
  { side: 'back', label: 'Back' },
];
const THUMB = 22;

type IconName = ComponentProps<typeof Ionicons>['name'];

/**
 * The review page's left panel while a model is being cleaned up: mark the
 * loose pieces the viewer found, set a crop box, then save the result in the
 * model's place. The marks live in the page; this only shows them and asks for
 * changes. Once saved, the page moves to the new version.
 */
export function CleanUpPanel({
  name,
  version,
  published,
  nextVersion,
  blocked,
  info,
  state,
  activeSide,
  summary,
  crossed,
  canUndo,
  saving,
  error,
  savedVersion,
  onChange,
  onUndo,
  onReset,
  onCancel,
  onSave,
}: {
  /** The wall's name and the version being cleaned. */
  name: string;
  version: number;
  /** Whether that version is published, so its clean-up is too. */
  published: boolean;
  /** The version a save would make. Null until it's known. */
  nextVersion: number | null;
  /** Why this version can't be cleaned up, like a newer one waiting for review. Undefined while that's checked; Save waits for it. */
  blocked: string | null | undefined;
  /** What the viewer found. Null while it's still looking. */
  info: CleanUpInfo | null;
  state: CleanUpState;
  /** The side whose ball is being dragged in the viewer. Its slider lights up. */
  activeSide: CropSide | null;
  /** What `state` removes. Null until the viewer has worked it out. */
  summary: CleanUpSummary | null;
  /** Names of the routes whose line runs over removed rock. */
  crossed: string[];
  canUndo: boolean;
  saving: boolean;
  error: string | null;
  /** Set once the new version is saved. */
  savedVersion: number | null;
  /** `kind` names what changed, so a slider's drag undoes as one step. */
  onChange: (next: CleanUpState, kind: string) => void;
  onUndo: () => void;
  onReset: () => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const theme = useTheme();
  const dark = useColorScheme() === 'dark';
  const warn = Difficulty[2][dark ? 'dark' : 'light'];
  const good = Difficulty[0][dark ? 'dark' : 'light'];
  const locked = saving || savedVersion != null;
  const found = info?.pieces.length ?? 0;
  const count = (n: number) => n.toLocaleString('en-US');
  const removed = summary?.removed ?? 0;
  const total = summary?.total ?? info?.total ?? 0;
  const share = total ? (removed / total) * 100 : 0;
  const next = nextVersion == null ? '' : ` as v${nextVersion}`;

  const body = info?.error ? (
    <View style={styles.section}>
      <AppText color="danger">{info.error}</AppText>
    </View>
  ) : (
    <>
      <View style={styles.section}>
        <AppText style={styles.bold}>Floating pieces</AppText>
        {info ? (
          <AppText>
            <AppText style={styles.bold}>{`${count(found)} found`}</AppText>
            {state.marked.length ? <AppText color="textSecondary">{` · ${count(state.marked.length)} marked`}</AppText> : null}
          </AppText>
        ) : (
          <AppText color="textSecondary">Looking for loose pieces…</AppText>
        )}
        <PanelButton
          icon="color-wand-outline"
          label="Mark all"
          onPress={() => onChange({ ...state, marked: (info?.pieces ?? []).map((_, i) => i) }, 'mark-all')}
          disabled={!found || state.marked.length === found}
        />
      </View>
      <View style={[styles.section, styles.divided, { borderTopColor: theme.border }]}>
        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <AppText style={styles.bold}>Crop box</AppText>
            <AppText type="small" color="textSecondary">
              {state.crop ? 'Drag a handle or use the arrow keys on a slider.' : 'Trim the edges of the scan.'}
            </AppText>
          </View>
          <Toggle label="Crop box" value={state.crop != null} onChange={(on) => onChange({ ...state, crop: on ? NO_TRIM : null }, 'crop')} />
        </View>
        {state.crop ? (
          <View style={styles.sliders}>
            {SIDES.map(({ side, label }) => (
              <TrimSlider
                key={side}
                label={label}
                live={side === activeSide}
                percent={Math.round(state.crop![side] * 100)}
                onChange={(percent) => onChange({ ...state, crop: { ...state.crop!, [side]: percent / 100 } }, `crop-${side}`)}
              />
            ))}
          </View>
        ) : null}
      </View>
    </>
  );

  return (
    <>
      {/* The crop sliders make the panel just too tall on most laptops. It still scrolls, without a bar showing up beside the sliders. */}
      <ScrollView style={styles.flex} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Locked while saving and once saved: the marks shown are the ones that were saved. */}
        <View style={locked ? styles.locked : undefined}>
          <View style={styles.header}>
            <PageTitle>Clean up</PageTitle>
            <AppText color="textSecondary">{lead(name, version, published)}</AppText>
          </View>
          {body}
        </View>
      </ScrollView>
      <View style={[styles.footer, { borderTopColor: theme.border, backgroundColor: theme.background }]}>
        {info?.error ? null : removed ? (
          <AppText type="small" style={styles.numbers}>
            Removes <AppText type="small" style={styles.bold}>{count(removed)}</AppText>
            {` of ${count(total)} triangles (${share < 1 ? '<1' : Math.round(share)}%)`}
          </AppText>
        ) : (
          <AppText type="small" color="textSecondary" style={styles.numbers}>
            {info ? `Nothing marked yet. Removes 0 of ${count(total)} triangles.` : 'Nothing marked yet.'}
          </AppText>
        )}
        {blocked ? (
          <View style={[styles.note, { backgroundColor: warn.bg }]}>
            <Ionicons name="alert-circle-outline" size={20} color={warn.text} />
            <AppText type="small" style={[styles.flex, styles.bold, { color: warn.text }]}>
              {blocked}
            </AppText>
          </View>
        ) : null}
        {crossed.length ? (
          <View style={[styles.note, { backgroundColor: warn.bg }]}>
            <Ionicons name="warning-outline" size={20} color={warn.text} />
            <AppText type="small" style={[styles.flex, { color: warn.text }]}>
              <AppText type="small" style={[styles.bold, { color: warn.text }]}>
                {crossed.length === 1 ? '1 route line crosses removed rock: ' : `${crossed.length} route lines cross removed rock: `}
              </AppText>
              {crossed.join(', ')}
            </AppText>
          </View>
        ) : null}
        {error ? (
          <AppText type="small" color="danger">
            {error}
          </AppText>
        ) : null}
        {savedVersion != null ? (
          <View style={[styles.note, { backgroundColor: good.bg }]}>
            <Ionicons name="checkmark-circle" size={24} color={good.text} />
            <AppText style={[styles.flex, styles.saved, { color: good.text }]}>{`Saved as v${savedVersion}. Opening it…`}</AppText>
          </View>
        ) : (
          <>
            <PanelButton
              icon="save-outline"
              label={saving ? 'Saving…' : `${published ? 'Save and publish' : 'Save'}${next}`}
              onPress={onSave}
              primary
              busy={saving}
              disabled={!removed || nextVersion == null || blocked !== null}
            />
            <View style={styles.row}>
              <PanelButton icon="arrow-undo-outline" label="Undo" onPress={onUndo} disabled={!canUndo || saving} tight />
              <PanelButton icon="refresh-outline" label="Reset" onPress={onReset} disabled={!canUndo || saving} tight />
              <PanelButton label="Cancel" onPress={onCancel} disabled={saving} tight />
            </View>
          </>
        )}
      </View>
    </>
  );
}

/** What saving does to the model being cleaned. */
function lead(name: string, version: number, published: boolean): string {
  return published
    ? `Saving replaces ${name} v${version} with the cleaned model, published right away. Climbers see it in its place.`
    : `Saving replaces ${name} v${version} with the cleaned model, which waits for review in its place.`;
}

/**
 * The scan flow's button (ActionButton), with two things this panel needs:
 * a spinner while saving, and a narrow form so three fit in one row.
 */
function PanelButton({
  label,
  icon,
  onPress,
  primary,
  disabled,
  busy,
  tight,
}: {
  label: string;
  icon?: IconName;
  onPress: () => void;
  primary?: boolean;
  disabled?: boolean;
  /** Shows a spinner in place of the icon, and takes no presses. */
  busy?: boolean;
  /** One of several in a row: shares the width and keeps its padding small. */
  tight?: boolean;
}) {
  const theme = useTheme();
  const inactive = disabled && !busy;
  const color = inactive ? theme.textSecondary : primary ? theme.background : theme.text;
  return (
    <MotionPressable
      role="button"
      onPress={onPress}
      disabled={disabled || busy}
      aria-busy={busy}
      style={[
        styles.button,
        tight && styles.tight,
        { backgroundColor: inactive ? theme.border : primary ? theme.text : theme.backgroundElement },
      ]}>
      {busy ? <ActivityIndicator color={color} /> : icon ? <Ionicons name={icon} size={20} color={color} /> : null}
      <AppText numberOfLines={1} style={[styles.buttonText, { color }]}>
        {label}
      </AppText>
    </MotionPressable>
  );
}

/**
 * One side of the crop box: drag, or click along the rail, to trim from 0 to
 * MAX_TRIM percent of the model's size on that side.
 */
function TrimSlider({
  label,
  live,
  percent,
  onChange,
}: {
  label: string;
  /** Moved by its ball in the viewer: lit, and its thumb haloed. */
  live: boolean;
  percent: number;
  onChange: (percent: number) => void;
}) {
  const theme = useTheme();
  const tint = Difficulty[1][useColorScheme() === 'dark' ? 'dark' : 'light'];
  const [width, setWidth] = useState(0);
  const { hovered, pointerProps } = usePointerHover();
  const travel = Math.max(width - THUMB, 1);
  const at = (percent / MAX_TRIM) * travel;

  function move(e: GestureResponderEvent) {
    if (!width) return;
    // The rail's children take no pointer events, so this is measured from the rail's own left edge.
    const next = Math.round(((e.nativeEvent.locationX - THUMB / 2) / travel) * MAX_TRIM);
    const clamped = Math.min(MAX_TRIM, Math.max(0, next));
    if (clamped !== percent) onChange(clamped);
  }

  return (
    <View style={[styles.slider, live && [styles.live, { backgroundColor: tint.bg }]]}>
      <View style={styles.sliderTop}>
        <AppText type="small" style={[styles.sliderLabel, live && { color: tint.text }]}>
          {label}
        </AppText>
        <AppText type="small" color="textSecondary" style={[styles.numbers, live && [styles.bold, { color: tint.text }]]}>
          {percent ? `trim ${percent}%` : '0%'}
        </AppText>
      </View>
      <View
        {...pointerProps}
        {...sliderKeys(percent, MAX_TRIM, 1, onChange)}
        role="slider"
        aria-valuetext={`${percent}%`}
        accessibilityLabel={`Trim the ${label.toLowerCase()}`}
        aria-valuemin={0}
        aria-valuemax={MAX_TRIM}
        aria-valuenow={percent}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={move}
        onResponderMove={move}
        style={styles.track}>
        <View style={[styles.rail, styles.untouchable, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]} />
        <View style={[styles.fill, styles.untouchable, { width: at + THUMB / 2, backgroundColor: theme.accent }]} />
        <View
          style={[
            styles.thumb,
            styles.untouchable,
            { left: at, borderColor: theme.accent, backgroundColor: theme.background },
            // The accent at 18%, as a halo.
            (live || hovered) && { boxShadow: `0 0 0 5px ${theme.accent}2E` },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingBottom: Spacing.three },
  locked: { opacity: 0.45, pointerEvents: 'none' },
  header: { padding: Spacing.three, paddingBottom: Spacing.two, gap: Spacing.one },
  section: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, gap: Spacing.two },
  divided: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: Spacing.two, paddingTop: Spacing.three },
  bold: { fontWeight: '700' },
  numbers: { fontVariant: ['tabular-nums'] },
  switchRow: { minHeight: TapTarget, flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  sliders: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: Spacing.two },
  // Two to a row, with the room left over as the gap between them.
  slider: { width: '47%', minHeight: TapTarget, justifyContent: 'center' },
  // Lit without moving: the padding is taken back out of the margin.
  live: { marginHorizontal: -Spacing.two, paddingHorizontal: Spacing.two, borderRadius: 10 },
  sliderTop: { flexDirection: 'row', justifyContent: 'space-between' },
  sliderLabel: { fontWeight: '600' },
  track: { height: TapTarget, justifyContent: 'center', cursor: 'pointer' },
  untouchable: { pointerEvents: 'none' },
  rail: { position: 'absolute', left: 0, right: 0, height: 4, borderRadius: 2, borderWidth: StyleSheet.hairlineWidth },
  fill: { position: 'absolute', left: 0, height: 4, borderRadius: 2 },
  thumb: { position: 'absolute', width: THUMB, height: THUMB, borderRadius: THUMB / 2, borderWidth: 2 },
  footer: { padding: Spacing.three, paddingTop: Spacing.two + Spacing.one, gap: Spacing.two, borderTopWidth: StyleSheet.hairlineWidth },
  note: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two + Spacing.half, padding: Spacing.two + Spacing.one, borderRadius: 12 },
  saved: { fontWeight: '600' },
  row: { flexDirection: 'row', gap: Spacing.two },
  button: {
    minHeight: TapTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    borderRadius: 26,
    paddingHorizontal: Spacing.four - Spacing.one,
  },
  tight: { flex: 1, paddingHorizontal: Spacing.two },
  buttonText: { fontSize: 16.5, lineHeight: 21, fontWeight: '700' },
});
