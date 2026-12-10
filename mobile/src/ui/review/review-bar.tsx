// The slim bar along the top of a model's review page: the way back, the
// model's name and version, and its status. It's grey, so it reads apart from
// the white panel under it.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import type { ModelStatus } from '@/core/database';
import type { DifficultyBand } from '@/core/grades';
import { useTheme } from '@/hooks/use-theme';
import { Chip } from '@/ui/profile/kit';
import { AppText } from '@/ui/text';

/** A model's status in words, and the color its chip takes. */
export const MODEL_STATUS: Record<ModelStatus, { label: string; band: DifficultyBand }> = {
  needs_review: { label: 'Waiting for review', band: 2 },
  published: { label: 'Published', band: 0 },
  rejected: { label: 'Rejected', band: 3 },
};

/** Where Back goes with no page to go back to, as when the page was opened from a copied link. */
const PROFILE = '/(tabs)/profile';
const HEIGHT = 44;
/** Reaches Back out to the 56 a tap needs. */
const SLOP = (56 - HEIGHT) / 2 + 2;

/** `title` is like "Cheap Date v4". */
export function ReviewBar({ title, status }: { title: string; status: ModelStatus }) {
  const theme = useTheme();
  return (
    <View style={[styles.bar, { backgroundColor: theme.backgroundElement, borderBottomColor: theme.border }]}>
      <Pressable role="button" accessibilityLabel="Back" onPress={back} hitSlop={SLOP} style={styles.back}>
        <Ionicons name="arrow-back" size={20} color={theme.text} />
      </Pressable>
      <AppText numberOfLines={1} style={styles.title}>
        {title}
      </AppText>
      <View style={styles.chip}>
        <Chip band={MODEL_STATUS[status].band} label={MODEL_STATUS[status].label} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + Spacing.half,
    paddingHorizontal: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  back: { height: HEIGHT, justifyContent: 'center' },
  title: { flexShrink: 1, fontWeight: '700' },
  chip: { marginLeft: 'auto', paddingLeft: Spacing.two },
});

/**
 * Back to whichever page opened this one, Profile or a wall's page. The
 * section's own stack only ever holds this page, so this asks the whole app,
 * not useBack's one stack. The tabs aren't above this page, so it can't
 * mean "the last tab".
 */
function back() {
  if (router.canGoBack()) router.back();
  else router.replace(PROFILE);
}
