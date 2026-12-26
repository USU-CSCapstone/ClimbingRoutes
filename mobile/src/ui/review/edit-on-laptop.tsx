// The way from the app into a model's editing page, for the moderator. The
// page needs a mouse and a wide screen, so on a phone it isn't opened: a
// short sheet says where to edit instead.
import Ionicons from '@expo/vector-icons/Ionicons';
import { type Href, router } from 'expo-router';
import { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { useTheme } from '@/hooks/use-theme';
import { Display } from '@/ui/home/kit';
import { ActionButton } from '@/ui/scan/controls';
import { AppText } from '@/ui/text';

/** From this width the web app opens the editing page: its two 360-wide panels leave room for the model. */
export const EDIT_WIDTH = 900;

/** The model version to edit, and how to name it to a person. */
export interface EditTarget {
  modelId: string;
  wall: string;
  version: number;
}

const WHY = 'Drawing route lines needs a mouse and a wide screen, so the editing page is in the web app.';

/**
 * `open` goes to /moderate/<model id> on the web at laptop width, pushed so
 * Back returns. Anywhere else it shows the laptop sheet, which the caller
 * renders as `sheet`.
 */
export function useEditOpener() {
  const { width } = useWindowDimensions();
  const [target, setTarget] = useState<EditTarget | null>(null);
  const here = Platform.OS === 'web' && width >= EDIT_WIDTH;

  function open(next: EditTarget) {
    if (here) router.push(`/moderate/${next.modelId}` as Href);
    else setTarget(next);
  }

  const sheet = target ? <LaptopSheet target={target} onClose={() => setTarget(null)} /> : null;
  return { open, sheet };
}

/**
 * "Edit <wall> on a laptop". A phone browser can copy the editing page's
 * address. The phone app can't: it has no clipboard and doesn't know the web
 * app's address, so it says where to find the wall instead.
 */
function LaptopSheet({ target, onClose }: { target: EditTarget; onClose: () => void }) {
  const reduce = useReduceMotion();
  const theme = useTheme();
  const safe = useSafeAreaInsets();
  const [copied, setCopied] = useState<boolean | null>(null);
  const name = `${target.wall} v${target.version}`;
  const url =
    Platform.OS === 'web' && typeof window !== 'undefined' ? `${window.location.origin}/moderate/${target.modelId}` : null;

  async function copy(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      // Some browsers refuse without a secure page. The link is still there to select.
      setCopied(false);
    }
  }

  return (
    <Modal visible transparent animationType={reduce === false ? 'fade' : 'none'} onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: theme.background, paddingBottom: Spacing.four + safe.bottom }]}>
          <Display style={styles.title}>{`Edit ${target.wall} on a laptop`}</Display>
          {url ? (
            <>
              <AppText color="textSecondary">{`${WHY} Open this link there:`}</AppText>
              <View style={[styles.link, { backgroundColor: theme.backgroundElement }]}>
                <Ionicons name="laptop-outline" size={20} color={theme.textSecondary} />
                <AppText selectable numberOfLines={2} style={styles.flex}>
                  {url}
                </AppText>
              </View>
              {copied === false ? (
                <AppText type="small" color="danger">
                  {"Couldn't copy it. Select the link and copy it instead."}
                </AppText>
              ) : null}
              <ActionButton primary icon={copied ? 'checkmark' : 'copy-outline'} label={copied ? 'Link copied' : 'Copy link'} onPress={() => copy(url)} />
            </>
          ) : (
            <AppText color="textSecondary">
              {`${WHY} On a laptop, open the web app signed in as the moderator, then pick ${name} on Profile, under Published or Waiting.`}
            </AppText>
          )}
          <ActionButton label="Close" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'flex-end', alignItems: 'center' },
  sheet: {
    width: '100%',
    maxWidth: 520,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: Spacing.three + Spacing.one,
    gap: Spacing.three,
  },
  title: { fontSize: 24, lineHeight: 28, letterSpacing: -0.7 },
  link: {
    minHeight: 56,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + Spacing.one,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
});
