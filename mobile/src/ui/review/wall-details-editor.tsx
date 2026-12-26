import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';

import { Spacing, TapTarget } from '@/constants/theme';
import type { Uuid } from '@/core/types';
import { WALL_DESCRIPTION_MAX, wallDetailsToStore } from '@/core/walls';
import { useOpenBetaArea } from '@/data/queries';
import { useSaveWallDetails } from '@/data/review';
import { useFetchWallDetails } from '@/data/wall-details';
import { useTheme } from '@/hooks/use-theme';
import { MotionPressable, usePointerHover } from '@/ui/motion';
import { ActionButton } from '@/ui/scan/controls';
import { AppText } from '@/ui/text';

/**
 * The team's own description for a wall, shown instead of OpenBeta's on the
 * pages that open the wall. The name stays OpenBeta's: it's how climbers find
 * the wall everywhere else. At rest it's one button; pressed, it becomes a form
 * in the same place. A description left empty, or the same as OpenBeta's, goes
 * back to OpenBeta's. Saving shows to everyone within a few minutes.
 */
export function WallDetailsEditor({ wallUuid }: { wallUuid: Uuid }) {
  const theme = useTheme();
  const openBeta = useOpenBetaArea(wallUuid).data;
  const fetchDetails = useFetchWallDetails(wallUuid);
  const save = useSaveWallDetails(wallUuid);
  // What's typed while the form is open, and whether the wall had a description of ours when it opened. Null when it's closed.
  const [draft, setDraft] = useState<{ description: string; ours: boolean } | null>(null);
  const [opening, setOpening] = useState(false);
  const [openError, setOpenError] = useState<string | null>(null);
  const { hovered, pointerProps } = usePointerHover();
  const [focused, setFocused] = useState(false);

  /**
   * Opens the form on what the server has this moment. Saving stores only what
   * differs from OpenBeta's and removes the rest, so a form started without the
   * wall's current description would wipe it. If it can't be loaded, the form
   * stays shut and says why.
   */
  async function open() {
    if (!openBeta || opening) return;
    setOpening(true);
    setOpenError(null);
    save.reset();
    try {
      const details = await fetchDetails();
      setDraft({ description: details?.description ?? openBeta.description ?? '', ours: details?.description != null });
    } catch (e) {
      setOpenError(e instanceof Error ? e.message : String(e));
    } finally {
      setOpening(false);
    }
  }

  if (!draft || !openBeta) {
    return (
      <>
        <ActionButton
          icon="create-outline"
          busy={opening}
          label={opening ? 'Loading…' : 'Edit description'}
          // The form starts from OpenBeta's text too, so it waits for it.
          disabled={!openBeta || opening}
          onPress={open}
        />
        {openError ? <AppText role="alert" color="danger">{`${openError} Nothing was changed. Try again.`}</AppText> : null}
      </>
    );
  }

  const close = () => setDraft(null);

  function revert() {
    if (confirm('Go back to OpenBeta’s description? Yours will be removed.')) save.mutate(null, { onSuccess: close });
  }

  return (
    <View style={styles.form}>
      <AppText type="small" color="textSecondary">
        Description
      </AppText>
      <TextInput
        {...pointerProps}
        value={draft.description}
        onChangeText={(description) => setDraft({ ...draft, description })}
        maxLength={WALL_DESCRIPTION_MAX}
        placeholder={openBeta.description ?? 'OpenBeta has no description for this wall'}
        placeholderTextColor={theme.textSecondary}
        accessibilityLabel="Description"
        multiline
        autoFocus
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[
          styles.input,
          styles.description,
          { color: theme.text, backgroundColor: theme.background, borderColor: focused ? theme.accent : hovered ? theme.textSecondary : theme.border },
        ]}
      />
      {save.error ? <AppText role="alert" color="danger">{save.error.message}</AppText> : null}
      <ActionButton
        icon="checkmark"
        busy={save.isPending}
        label={save.isPending ? 'Saving…' : 'Save'}
        onPress={() => save.mutate(wallDetailsToStore(draft.description, openBeta), { onSuccess: close })}
        disabled={save.isPending}
        primary
      />
      <ActionButton label="Cancel" onPress={close} disabled={save.isPending} />
      {/* Only when there's a description of ours to remove. */}
      {draft.ours ? (
        <MotionPressable
          kind="link"
          role="button"
          onPress={revert}
          disabled={save.isPending}
          style={[styles.revert, save.isPending && styles.disabled]}>
          <Ionicons name="arrow-undo-outline" size={20} color={theme.accent} />
          <AppText style={[styles.revertText, { color: theme.accent }]}>Use OpenBeta’s</AppText>
        </MotionPressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: Spacing.two },
  // No browser focus ring: the box's own border shows the focus. ('none' isn't in React Native's types.)
  input: { borderRadius: 12, padding: Spacing.three, fontSize: 16, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null) },
  description: { minHeight: TapTarget * 2.5, lineHeight: 22, textAlignVertical: 'top', borderWidth: 2 },
  revert: { minHeight: TapTarget, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  revertText: { fontWeight: '700' },
  disabled: { opacity: 0.5 },
});
