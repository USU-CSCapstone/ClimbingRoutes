import Ionicons from '@expo/vector-icons/Ionicons';
import { type ComponentProps, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Difficulty, Spacing, TapTarget } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { tap } from '@/ui/haptics';
import { MotionPressable } from '@/ui/motion';
import { AppText } from '@/ui/text';
import type { ShownRoute } from '@/ui/wall/types';
import { NumberBadge } from '@/ui/wall/parts';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** The pill's height: the 56 a tap needs, and a little room around it. */
const HEIGHT = TapTarget + Spacing.two;
/** Below these model widths, the drawing tools and then Save drop their words, so the pill stays one row. */
const ALL_LABELS = 920;
const SAVE_LABEL = 600;
/** A passing note, like "Saved 3:04 PM", shows this long. An error stays until the next change. */
const NOTE_MS = 4000;

/**
 * Drawing controls for the picked route, as one pill floating at the foot of
 * the model: the route and its state, then draw, undo and clear, then delete
 * and save, then close. It sits over the model rather than in the side panel,
 * so the route list keeps the panel's whole height.
 */
export function DrawPanel({
  route,
  points,
  drawing,
  unsaved,
  savedLine,
  status,
  busy,
  width,
  onDraw,
  onUndo,
  onClear,
  onSave,
  onDelete,
  onClose,
}: {
  route: ShownRoute;
  points: number;
  drawing: boolean;
  /** The line differs from what's saved. */
  unsaved: boolean;
  /** A line for this route is saved on this version. */
  savedLine: boolean;
  /** The last thing that happened, like "That click missed the wall" or an error. */
  status: { text: string; error?: boolean } | null;
  busy: boolean;
  /** The model area's width, which the pill fits inside. */
  width: number;
  onDraw: (on: boolean) => void;
  onUndo: () => void;
  onClear: () => void;
  onSave: () => void;
  onDelete: () => void;
  /** Closes the pill, as picking the route again does. */
  onClose: () => void;
}) {
  const theme = useTheme();
  const amber = Difficulty[2][useColorScheme() === 'dark' ? 'dark' : 'light'];
  const labels = width >= ALL_LABELS;
  const saveLabel = width >= SAVE_LABEL;
  // A note that isn't an error goes after a few seconds, and the line's state shows again.
  const [faded, setFaded] = useState<typeof status>(null);
  useEffect(() => {
    if (!status || status.error) return;
    const timer = setTimeout(() => setFaded(status), NOTE_MS);
    return () => clearTimeout(timer);
  }, [status]);
  const note = status && status !== faded ? status : null;

  const count = `${points} ${points === 1 ? 'point' : 'points'}`;
  let state;
  if (note && !note.error) {
    state = (
      <AppText type="small" role="status" color="textSecondary" numberOfLines={1}>
        {note.text}
      </AppText>
    );
  } else if (drawing) {
    state = (
      <View style={styles.stateRow}>
        <View style={[styles.dot, { backgroundColor: theme.accent }]} />
        <AppText type="small" color="textSecondary" numberOfLines={1} style={styles.shrink}>
          {`Drawing · ${count} · Esc stops`}
        </AppText>
      </View>
    );
  } else if (unsaved) {
    state = (
      <AppText type="small" color="textSecondary" numberOfLines={1}>
        {points ? `${count} · ` : 'Cleared · '}
        <AppText type="small" style={[styles.bold, { color: amber.text }]}>
          unsaved
        </AppText>
      </AppText>
    );
  } else {
    state = (
      <AppText type="small" color="textSecondary" numberOfLines={1}>
        {points ? `${count} · saved` : 'No line yet'}
      </AppText>
    );
  }

  return (
    <View style={styles.place}>
      {note?.error ? (
        <AppText role="alert" color="danger" style={[styles.error, { backgroundColor: theme.raised }]}>
          {note.text}
        </AppText>
      ) : null}
      <View
        style={[
          styles.pill,
          { maxWidth: width ? width - 2 * Spacing.three : undefined, backgroundColor: theme.raised, borderColor: theme.border },
        ]}>
        <View style={styles.route}>
          <NumberBadge route={route} linesKnown />
          <View style={styles.shrink}>
            <AppText numberOfLines={1} style={styles.name}>
              {route.name}
            </AppText>
            {state}
          </View>
        </View>
        <Divider />
        <PillButton
          icon={drawing ? 'checkmark' : 'brush-outline'}
          label={drawing ? 'Stop drawing' : points ? 'Add points' : 'Draw line'}
          showLabel={labels}
          kind={drawing ? 'on' : 'outline'}
          onPress={() => onDraw(!drawing)}
        />
        <PillButton icon="arrow-undo" label="Undo" showLabel={labels} onPress={onUndo} disabled={!points || busy} />
        <PillButton icon="close" label="Clear" showLabel={labels} onPress={onClear} disabled={!points || busy} />
        <Divider />
        {savedLine ? (
          <PillButton icon="trash-outline" label="Delete saved line" showLabel={false} danger onPress={onDelete} disabled={busy} />
        ) : null}
        <PillButton
          icon="save-outline"
          label={busy ? 'Saving…' : 'Save line'}
          showLabel={saveLabel}
          kind="filled"
          busy={busy}
          onPress={onSave}
          disabled={!unsaved || points < 2}
        />
        <PillButton icon="close" label="Close" showLabel={false} onPress={onClose} />
      </View>
    </View>
  );
}

function Divider() {
  const theme = useTheme();
  return <View style={[styles.divider, { backgroundColor: theme.border }]} />;
}

/**
 * One of the pill's buttons, 56 high. Quiet text by default; `outline` and
 * `on` are the draw toggle off and on, `filled` is Save. Without its label
 * it's a round icon, and the label is still read out.
 */
function PillButton({
  icon,
  label,
  showLabel,
  kind = 'quiet',
  danger,
  busy,
  disabled,
  onPress,
}: {
  icon: IconName;
  label: string;
  showLabel: boolean;
  kind?: 'quiet' | 'outline' | 'on' | 'filled';
  danger?: boolean;
  busy?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const color = kind === 'filled' ? theme.saveText : kind === 'on' ? theme.accent : danger ? theme.danger : theme.text;
  return (
    <MotionPressable
      kind={showLabel ? 'choice' : 'icon'}
      role="button"
      accessibilityLabel={label}
      aria-pressed={kind === 'on' || kind === 'outline' ? kind === 'on' : undefined}
      disabled={disabled || busy}
      aria-busy={busy}
      onPress={() => {
        tap();
        onPress();
      }}
      style={[
        styles.button,
        showLabel ? styles.labelled : styles.round,
        kind === 'outline' && { borderWidth: 1.5, borderColor: theme.border },
        // The accent at 12%, under an accent edge.
        kind === 'on' && { borderWidth: 1.5, borderColor: theme.accent, backgroundColor: `${theme.accent}1F` },
        kind === 'filled' && { backgroundColor: theme.save },
        disabled && !busy && styles.disabled,
      ]}>
      {busy ? <ActivityIndicator color={color} /> : <Ionicons name={icon} size={20} color={color} />}
      {showLabel ? (
        <AppText numberOfLines={1} style={[styles.buttonText, { color }]}>
          {label}
        </AppText>
      ) : null}
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  // Across the foot of the model, so the pill can centre itself. Clicks between it and the edges reach the model.
  place: { position: 'absolute', left: 0, right: 0, bottom: Spacing.three, alignItems: 'center', pointerEvents: 'box-none' },
  error: { maxWidth: '90%', marginBottom: Spacing.two, borderRadius: 12, padding: Spacing.three },
  pill: {
    height: HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingLeft: Spacing.three - Spacing.one,
    paddingRight: Spacing.one,
    borderRadius: HEIGHT / 2,
    borderWidth: StyleSheet.hairlineWidth,
    boxShadow: '0 6px 20px rgba(0, 0, 0, 0.28)',
  },
  route: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two + Spacing.half, flexShrink: 1, minWidth: 96, maxWidth: 280, marginRight: Spacing.one },
  shrink: { flexShrink: 1, minWidth: 0 },
  name: { fontWeight: '700' },
  stateRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one + Spacing.half },
  dot: { width: 8, height: 8, borderRadius: 4 },
  bold: { fontWeight: '700' },
  divider: { width: StyleSheet.hairlineWidth, height: TapTarget - Spacing.three, marginHorizontal: Spacing.one },
  button: { height: TapTarget, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.two, borderRadius: TapTarget / 2 },
  labelled: { paddingHorizontal: Spacing.three },
  round: { width: TapTarget },
  buttonText: { fontSize: 16, lineHeight: 21, fontWeight: '700' },
  disabled: { opacity: 0.4 },
});
