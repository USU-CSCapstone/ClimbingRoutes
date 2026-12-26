import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Difficulty, Spacing, TapTarget } from '@/constants/theme';
import type { WallModel } from '@/core/database';
import { useApproveModel, useRejectModel, useVersionBlock } from '@/data/review';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { usePointerHover } from '@/ui/motion';
import { ActionButton } from '@/ui/scan/controls';
import { AppText } from '@/ui/text';

/**
 * Approve or reject a model waiting for review. Approving publishes it to
 * everyone and can't be undone in the app, so it asks first, mentioning
 * unsaved or undrawn lines. Rejecting asks why. Approve is held back while a
 * newer published version would keep climbers from seeing this one, and
 * until that's been checked.
 */
export function DecisionPanel({
  model,
  name,
  drawn,
  total,
  unsaved,
  ready,
}: {
  model: WallModel;
  name: string;
  /** Routes with a saved line on this version, out of `total`. */
  drawn: number;
  total: number;
  unsaved: boolean;
  /** The wall's routes and saved lines have loaded, so the confirmation is accurate. */
  ready: boolean;
}) {
  const theme = useTheme();
  const warn = Difficulty[2][useColorScheme() === 'dark' ? 'dark' : 'light'];
  const approve = useApproveModel(model);
  const reject = useRejectModel(model);
  const block = useVersionBlock(model, 'approve', true);
  const { hovered, pointerProps } = usePointerHover();
  const [focused, setFocused] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState('');
  const busy = approve.isPending || reject.isPending;
  const error = approve.error ?? reject.error ?? block.error;
  // Undefined while it's being checked, or if the check failed.
  const blocked = block.data;

  function confirmApprove() {
    const warnings = [
      unsaved ? 'Some lines aren’t saved and won’t be published.' : null,
      drawn < total ? `${drawn} of ${total} routes have a line.` : null,
    ].filter(Boolean);
    const text = [`Publish ${name} v${model.version}?`, ...warnings, 'Everyone will see it, and it can’t be unpublished.'];
    if (confirm(text.join('\n\n'))) approve.mutate();
  }

  return (
    <View style={styles.panel}>
      {error ? <AppText role="alert" color="danger">{error.message}</AppText> : null}
      {blocked && !rejecting ? (
        <View style={[styles.blocked, { backgroundColor: warn.bg }]}>
          <Ionicons name="alert-circle-outline" size={20} color={warn.text} />
          <AppText type="small" style={[styles.blockedText, { color: warn.text }]}>
            {blocked}
          </AppText>
        </View>
      ) : null}
      {rejecting ? (
        <>
          <TextInput
            {...pointerProps}
            accessibilityLabel="Reason for rejecting the model"
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            value={note}
            onChangeText={setNote}
            placeholder="Why? For example: photos didn’t overlap, model is warped"
            placeholderTextColor={theme.textSecondary}
            multiline
            style={[
              styles.note,
              { color: theme.text, backgroundColor: theme.backgroundElement, borderColor: focused ? theme.accent : hovered ? theme.textSecondary : 'transparent' },
            ]}
          />
          {/* Their Profile shows it under the scan, as why it wasn't used. */}
          <AppText type="small" color="textSecondary">
            Whoever scanned the wall will see this.
          </AppText>
          <ActionButton
            icon="close-circle-outline"
            busy={reject.isPending}
            label={reject.isPending ? 'Rejecting…' : 'Reject model'}
            onPress={() => reject.mutate(note)}
            disabled={busy || !note.trim()}
            primary
          />
          <ActionButton label="Cancel" onPress={() => setRejecting(false)} disabled={busy} />
        </>
      ) : (
        <>
          <ActionButton
            icon="checkmark-circle-outline"
            busy={approve.isPending}
            label={approve.isPending ? 'Publishing…' : 'Approve and publish'}
            onPress={confirmApprove}
            disabled={busy || !ready || blocked !== null}
            primary
          />
          <ActionButton icon="close-circle-outline" label="Reject" onPress={() => setRejecting(true)} disabled={busy} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: Spacing.two },
  blocked: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two + Spacing.half, padding: Spacing.two + Spacing.one, borderRadius: 12 },
  blockedText: { flex: 1, fontWeight: '700' },
  note: { borderWidth: 2, minHeight: TapTarget * 1.5, borderRadius: 12, padding: Spacing.three, fontSize: 16, textAlignVertical: 'top' },
});
