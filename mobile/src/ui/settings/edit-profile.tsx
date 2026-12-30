import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Spacing, TapTarget } from '@/constants/theme';
import { cleanUsername, USERNAME_HINT, usernameProblem } from '@/core/username';
import { useProfile, useSession, useSetUsername, useUsernameAvailable } from '@/data/auth';
import { AVATAR_COLORS, DEFAULT_AVATAR_COLOR, useRemoveAvatar, useSetAvatar, useSetAvatarColor } from '@/data/avatar';
import { useCoverPhoto } from '@/data/guide-prefs';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { useTheme } from '@/hooks/use-theme';
import { PhotoButton, SectionLink } from '@/ui/guide/controls';
import { Cover, PhotoError } from '@/ui/guide/media';
import { tap } from '@/ui/haptics';
import { CLIP, Headline, NO_CLICK_FOCUS } from '@/ui/kit';
import { MotionPressable } from '@/ui/motion';
import { Avatar } from '@/ui/profile/avatar';
import { Busy, Field, Help, useDebounced } from '@/ui/profile/kit';
import { ActionButton } from '@/ui/scan/controls';
import { Group, Row } from '@/ui/settings/kit';
import { AppText } from '@/ui/text';

const PICTURE = 88;

/** Where a new photo comes from. */
type Source = 'library' | 'camera';

/**
 * Opens the phone's photo library or camera and returns the picture picked,
 * cropped square by the phone's own editor, or null if the picker was closed.
 * On the web it's the browser's file dialog, and the square is cut afterwards.
 */
async function pickPhoto(source: Source): Promise<{ uri: string; mimeType?: string } | null> {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.6 };
  if (source === 'camera') {
    const access = await ImagePicker.requestCameraPermissionsAsync();
    if (!access.granted) throw new Error('Allow camera access in your phone’s settings to take a photo.');
  }
  const result = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  const picked = result.canceled ? null : result.assets[0];
  return picked ? { uri: picked.uri, mimeType: picked.mimeType } : null;
}

/**
 * Your picture and username. The picture is a photo you choose, or without
 * one, the first letter of your username on a color you pick. Only you see
 * either: profiles are private.
 */
export function EditProfile() {
  const reduce = useReduceMotion();
  const theme = useTheme();
  const { session } = useSession();
  const { profile, error: profileError } = useProfile();
  const setAvatar = useSetAvatar();
  const removeAvatar = useRemoveAvatar();
  const setColor = useSetAvatarColor();
  const [choosing, setChoosing] = useState(false);
  const [pickError, setPickError] = useState<string | null>(null);

  if (!profile) {
    return profileError ? (
      <AppText color="danger" style={styles.pad}>
        {profileError.message}
      </AppText>
    ) : (
      <Busy />
    );
  }

  const name = profile.username ?? session?.user.email?.split('@')[0] ?? 'You';
  const hasPhoto = profile.avatar_path != null;
  const busy = setAvatar.isPending || removeAvatar.isPending;
  const color = profile.avatar_color ?? DEFAULT_AVATAR_COLOR;
  const error = pickError ?? setAvatar.error?.message ?? removeAvatar.error?.message ?? setColor.error?.message ?? null;

  async function choose(source: Source) {
    setChoosing(false);
    setPickError(null);
    setAvatar.reset();
    removeAvatar.reset();
    try {
      const photo = await pickPhoto(source);
      if (photo) setAvatar.mutate(photo);
    } catch (e) {
      setPickError(e instanceof Error ? e.message : String(e));
    }
  }

  // A phone can take a new photo or choose one, so it asks which. A computer only has files.
  const start = () => (Platform.OS === 'web' ? choose('library') : setChoosing(true));

  const colors = (
    <View role="radiogroup" accessibilityLabel="The color behind your letter" style={styles.colors}>
      {AVATAR_COLORS.map((option, index) => {
        const on = option === color;
        return (
          <MotionPressable
            kind="icon"
            key={option}
            role="radio"
            accessibilityLabel={COLOR_NAMES[index]}
            disabled={setColor.isPending}
            aria-checked={on}
            aria-busy={setColor.isPending && setColor.variables === option}
            onPress={() => {
              if (on) return;
              tap();
              setColor.mutate(option);
            }}
            {...NO_CLICK_FOCUS}
            style={styles.colorTarget}>
            <View style={[styles.ring, on && { borderColor: theme.text }]}>
              <View style={[styles.swatch, { backgroundColor: option, borderColor: theme.border }]} />
            </View>
          </MotionPressable>
        );
      })}
    </View>
  );

  return (
    <View style={styles.page}>
      {profile.is_moderator ? null : <ProfileBanner />}
      <View style={styles.picture}>
        <MotionPressable kind="choice" role="button" accessibilityLabel={hasPhoto ? 'Change your photo' : 'Add a photo'} onPress={start} disabled={busy}>
          <Avatar profile={profile} name={name} size={PICTURE} />
          <View style={[styles.badge, { backgroundColor: theme.text, borderColor: theme.background }]}>
            <Ionicons name="camera-outline" size={17} color={theme.background} />
          </View>
        </MotionPressable>
        {busy ? <Busy /> : hasPhoto ? <SectionLink label="Remove photo" onPress={() => removeAvatar.mutate()} /> : null}
        {error ? <AppText role="alert" color="danger">{error}</AppText> : null}
        <AppText type="small" color="textSecondary" style={styles.center}>
          Only you see your photo. Profiles are private.
        </AppText>
      </View>

      <Username current={profile.username ?? ''} />

      <View style={styles.block}>
        <AppText type="small" color="textSecondary">
          {hasPhoto ? 'Without a photo' : 'Your letter'}
        </AppText>
        <View style={styles.letterRow}>
          <Avatar profile={profile} name={name} size={40} photo={false} />
          {colors}
        </View>
        <Help>{hasPhoto ? 'Your first letter shows instead, in the color you pick.' : 'Your picture is your first letter, in the color you pick.'}</Help>
      </View>

      {choosing ? (
        <Modal visible transparent animationType={reduce === false ? 'fade' : 'none'} onRequestClose={() => setChoosing(false)} statusBarTranslucent>
          <View style={styles.backdrop}>
            <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={() => setChoosing(false)} />
            <View style={[styles.sheet, { backgroundColor: theme.background }]}>
              <Headline style={styles.sheetTitle}>Profile photo</Headline>
              <Group>
                <Row first icon="images-outline" title="Choose from your photos" detail="You crop it to a square next" onPress={() => choose('library')} />
                <Row icon="camera-outline" title="Take a photo" onPress={() => choose('camera')} />
              </Group>
              <ActionButton label="Cancel" onPress={() => setChoosing(false)} />
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

function ProfileBanner() {
  const cover = useCoverPhoto('profile');
  return (
    <View style={{ gap: Spacing.two }}>
      <View style={styles.banner}>
        <Cover kind="profile" photo={cover.uri} />
        <PhotoButton label="Choose banner image" icon="camera-outline" onPress={cover.choose} />
      </View>
      <View style={styles.bannerInfo}>
        <AppText type="small" color="textSecondary" style={{ flex: 1 }}>Your banner stays on this device.</AppText>
        {cover.uri ? <SectionLink label="Reset banner" onPress={cover.reset} /> : null}
      </View>
      {cover.error ? <PhotoError /> : null}
    </View>
  );
}

/** The username, with a check as you type that the new one is free, and a button to save it. */
function Username({ current }: { current: string }) {
  const theme = useTheme();
  const setUsername = useSetUsername();
  // Null until it's typed in, so the box shows the saved username.
  const [typed, setTyped] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const name = cleanUsername(typed ?? current);
  const renaming = name !== current;
  const problem = renaming ? usernameProblem(name) : null;
  // Asked once typing pauses. An answer for an earlier spelling doesn't count for this one.
  const settled = useDebounced(name, 350);
  const caseOnly = renaming && name.toLowerCase() === current.toLowerCase();
  const answer = useUsernameAvailable(renaming && !caseOnly ? settled : '');
  const free = renaming && !caseOnly && settled === name && !problem ? answer : undefined;
  const ready = renaming && !problem && free !== false && !setUsername.isPending;

  function save() {
    if (!ready) return;
    setUsername.mutate(name, {
      onSuccess: () => {
        setTyped(null);
        setSaved(true);
      },
    });
  }

  return (
    <View style={styles.block}>
      <AppText type="small" color="textSecondary">
        Username
      </AppText>
      <Field
        icon="person-outline"
        value={typed ?? current}
        onChangeText={(text) => {
          setTyped(text);
          setSaved(false);
          setUsername.reset();
        }}
        placeholder="Pick a username"
        autoComplete="username-new"
        maxLength={20}
        returnKeyType="done"
        onSubmitEditing={save}
        end={free === true ? <Ionicons name="checkmark-circle" size={22} color={theme.pine} /> : null}
      />
      {setUsername.error ? (
        <Help tone="bad">{setUsername.error.message}</Help>
      ) : problem ? (
        <Help tone="bad">{problem}</Help>
      ) : free === true ? (
        <Help tone="good">{`${name} is free`}</Help>
      ) : free === false ? (
        <Help tone="bad">{`${name} is taken`}</Help>
      ) : saved ? (
        <Help tone="good">Saved.</Help>
      ) : (
        <Help>{USERNAME_HINT}</Help>
      )}
      {renaming ? <ActionButton busy={setUsername.isPending} label={setUsername.isPending ? 'Saving…' : 'Save username'} onPress={save} disabled={!ready} primary /> : null}
    </View>
  );
}

const COLOR_NAMES = ['Sky blue', 'Green', 'Orange', 'Red', 'Lavender', 'White'];
const RING = 40;

const styles = StyleSheet.create({
  pad: { padding: Spacing.three },
  center: { textAlign: 'center' },
  page: { gap: Spacing.four },
  picture: { alignItems: 'center', gap: Spacing.three - Spacing.one },
  badge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  banner: { height: 144, borderRadius: 15, overflow: CLIP, alignItems: 'flex-end', padding: Spacing.one },
  bannerInfo: { flexDirection: 'row', gap: Spacing.two, alignItems: 'center' },
  block: { gap: Spacing.two },
  letterRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  colors: { flexDirection: 'row', flexWrap: 'wrap', maxWidth: '100%' },
  colorTarget: { minWidth: RING, minHeight: TapTarget, justifyContent: 'center', borderRadius: RING / 2 },
  // The ring is always there, clear until picked, so picking doesn't shift the row.
  ring: { width: RING, height: RING, borderRadius: RING / 2, borderWidth: 2.5, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  swatch: { width: RING - 12, height: RING - 12, borderRadius: (RING - 12) / 2, borderWidth: StyleSheet.hairlineWidth * 2 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: Spacing.three + Spacing.one, paddingBottom: Spacing.five, gap: Spacing.three },
  sheetTitle: { fontSize: 24, lineHeight: 28, letterSpacing: -0.7 },
});
