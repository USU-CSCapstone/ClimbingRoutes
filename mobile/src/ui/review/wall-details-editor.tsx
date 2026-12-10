import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Spacing, TapTarget } from '@/constants/theme';
import type { Uuid } from '@/core/types';
import { WALL_DESCRIPTION_MAX, WALL_NAME_MAX, wallDetailsToStore } from '@/core/walls';
import { useOpenBetaArea } from '@/data/queries';
import { useSaveWallDetails } from '@/data/review';
import { useFetchWallDetails } from '@/data/wall-details';
import { useTheme } from '@/hooks/use-theme';
import { ActionButton } from '@/ui/scan/controls';
import { AppText } from '@/ui/text';

/**
 * The team's own name and description for a wall, shown instead of OpenBeta's
 * on the pages that open the wall. At rest it's one button; pressed, it becomes
 * a form in the same place. A field left empty, or the same as OpenBeta's,
 * goes back to OpenBeta's. Saving shows to everyone within a few minutes.
 */
export function WallDetailsEditor({ wallUuid }: { wallUuid: Uuid }) {
  const theme = useTheme();
  const openBeta = useOpenBetaArea(wallUuid).data;
  const fetchDetails = useFetchWallDetails(wallUuid);
  const save = useSaveWallDetails(wallUuid);
  // What's typed while the form is open, and whether the wall had details of ours when it opened. Null when it's closed.
  const [draft, setDraft] = useState<{ name: string; description: string; ours: boolean } | null>(null);
  const [opening, setOpening] = useState(false);
  const [openError, setOpenError] = useState<string | null>(null);
  const [nameFocused, setNameFocused] = useState(false);

  /**
   * Opens the form on what the server has this moment. Saving stores only what
   * differs from OpenBeta's and removes the rest, so a form started without the
   * wall's current details would wipe them. If they can't be loaded, the form
   * stays shut and says why.
   */
  async function open() {
    if (!openBeta || opening) return;
    setOpening(true);
    setOpenError(null);
    save.reset();
    try {
      const details = await fetchDetails();
      setDraft({
        name: details?.name ?? openBeta.name,
        description: details?.description ?? openBeta.description ?? '',
        ours: details != null,
      });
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
          label={opening ? 'Loading…' : 'Edit name and description'}
          // The form starts from OpenBeta's text too, so it waits for it.
          disabled={!openBeta || opening}
          onPress={open}
        />
        {openError ? <AppText color="danger">{`${openError} Nothing was changed. Try again.`}</AppText> : null}
      </>
    );
  }

  const close = () => setDraft(null);

  function revert() {
    if (confirm('Go back to OpenBeta’s name and description? Yours will be removed.')) save.mutate(null, { onSuccess: close });
  }

  return (
    <View style={styles.form}>
      <AppText type="label" color="textSecondary">
        Name
      </AppText>
      <TextInput
        value={draft.name}
        onChangeText={(name) => setDraft({ ...draft, name })}
        maxLength={WALL_NAME_MAX}
        placeholder={openBeta.name}
        placeholderTextColor={theme.textSecondary}
        accessibilityLabel="Name"
        autoFocus
        onFocus={() => setNameFocused(true)}
        onBlur={() => setNameFocused(false)}
        style={[styles.input, styles.name, { color: theme.text, backgroundColor: theme.background, borderColor: nameFocused ? theme.accent : theme.border }]}
      />
      <AppText color="textSecondary" style={styles.original}>
        {`OpenBeta: ${openBeta.name}`}
      </AppText>
      <AppText type="label" color="textSecondary" style={styles.second}>
        Description
      </AppText>
      <TextInput
        value={draft.description}
        onChangeText={(description) => setDraft({ ...draft, description })}
        maxLength={WALL_DESCRIPTION_MAX}
        placeholder={openBeta.description ?? 'OpenBeta has no description for this wall'}
        placeholderTextColor={theme.textSecondary}
        accessibilityLabel="Description"
        multiline
        style={[styles.input, styles.description, { color: theme.text, backgroundColor: theme.backgroundElement }]}
      />
      {save.error ? <AppText color="danger">{save.error.message}</AppText> : null}
      <ActionButton
        icon="checkmark"
        label={save.isPending ? 'Saving…' : 'Save'}
        onPress={() => save.mutate(wallDetailsToStore(draft, openBeta), { onSuccess: close })}
        disabled={save.isPending}
        primary
      />
      <ActionButton label="Cancel" onPress={close} disabled={save.isPending} />
      {/* Only when there's something of ours to remove. */}
      {draft.ours ? (
        <Pressable
          role="button"
          onPress={revert}
          disabled={save.isPending}
          style={({ pressed }) => [styles.revert, pressed && styles.pressed, save.isPending && styles.disabled]}>
          <Ionicons name="arrow-undo-outline" size={20} color={theme.accent} />
          <AppText style={[styles.revertText, { color: theme.accent }]}>Use OpenBeta’s</AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: Spacing.two },
  // No browser focus ring: the name box's own border shows the focus. ('none' isn't in React Native's types.)
  input: { borderRadius: 12, padding: Spacing.three, fontSize: 16, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null) },
  name: { minHeight: TapTarget, borderWidth: 2 },
  original: { fontSize: 13, lineHeight: 17, paddingHorizontal: Spacing.one, marginTop: -Spacing.one },
  second: { marginTop: Spacing.one },
  description: { minHeight: TapTarget * 2.5, lineHeight: 22, textAlignVertical: 'top' },
  revert: { minHeight: TapTarget, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  revertText: { fontWeight: '700' },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.5 },
});
