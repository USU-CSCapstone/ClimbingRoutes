// The Profile tab with nobody signed in: what an account is for, then the two
// ways in. All three pages keep the dark top the signed-in profile has.
import Ionicons from '@expo/vector-icons/Ionicons';
import { type Href, router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Difficulty, Guide, MaxContentWidth, Spacing, TapTarget } from '@/constants/theme';
import type { DifficultyBand } from '@/core/grades';
import { cleanUsername, USERNAME_HINT, usernameProblem } from '@/core/username';
import { useSignIn, useSignUp, useUsernameAvailable } from '@/data/auth';
import { useTheme } from '@/hooks/use-theme';
import { BackButton, Button } from '@/ui/components';
import { PhotoButton } from '@/ui/guide/controls';
import { Cover, PhotoError, usePhoto } from '@/ui/guide/media';
import { Logbook } from '@/ui/profile/logbook';
import { SHEET_OVERLAP } from '@/ui/home/hero';
import { CLIP, Display, Fade, Headline } from '@/ui/home/kit';
import { MotionPressable, usePointerHover } from '@/ui/motion';
import { Field, GUTTER, Help, type IconName, useDebounced, useTint } from '@/ui/profile/kit';
import { ActionButton } from '@/ui/scan/controls';
import { AppText } from '@/ui/text';
import { WallCut } from '@/ui/tips/art';
import { VIEWER_BACKGROUND } from '@/ui/wall/model-layer';
import { OnModel } from '@/ui/wall/parts';

/** The shortest password the server takes. */
const PASSWORD_MIN = 6;
/** The forms keep to a column this wide on a big screen. */
const FORM_WIDTH = 480;

/** What an account is for, named and nothing more. */
const PERKS: { band: DifficultyBand; icon: IconName; title: string }[] = [
  { band: 1, icon: 'bookmark', title: 'Save routes' },
  { band: 0, icon: 'checkmark-circle', title: 'Mark what you’ve climbed' },
  { band: 2, icon: 'cube', title: 'Scan a wall' },
];

type Page = 'welcome' | 'create' | 'sign-in';

export function SignedOut({ width, wide }: { width: number; wide: boolean }) {
  const [page, setPage] = useState<Page>('welcome');
  const [name, setName] = useState('');
  if (page === 'create') return <CreateAccount width={width} wide={wide} onBack={() => setPage('welcome')} onSignIn={() => setPage('sign-in')} />;
  if (page === 'sign-in') return <SignIn width={width} wide={wide} onBack={() => setPage('welcome')} onCreate={() => setPage('create')} />;
  return <Welcome name={name} setName={setName} wide={wide} onCreate={() => setPage('create')} onSignIn={() => setPage('sign-in')} />;
}

function Welcome({ name, setName, wide, onCreate, onSignIn }: {
  name: string;
  setName: (name: string) => void;
  wide: boolean;
  onCreate: () => void;
  onSignIn: () => void;
}) {
  const theme = useTheme();
  const photo = usePhoto('guest');
  const [editing, setEditing] = useState(false);
  return (
    <View style={styles.flex}>
      <View style={styles.hero}>
        <Cover kind="guest" />
        <View style={styles.coverContent}>
          <View style={styles.identity}>
            <View style={styles.avatar}><Ionicons name="trail-sign-outline" size={29} color={Guide.ink} /></View>
            <View style={styles.flex}>
              <Display style={styles.guest} numberOfLines={1}>{name.trim() || 'Guest climber'}</Display>
              <AppText type="small" style={styles.temporary}>Temporary profile</AppText>
            </View>
            <PhotoButton icon={editing ? 'checkmark' : 'pencil'} label={editing ? 'Done' : 'Edit temporary profile'}
              onPress={() => setEditing(!editing)} />
          </View>
          <Headline style={styles.title}>My logbook</Headline>
        </View>
      </View>
      <View style={[styles.sheet, { backgroundColor: theme.background }]}>
        <View style={styles.log}>
          {editing ? (
            <View style={styles.edit}>
              <Field icon="person-outline" value={name} onChangeText={setName} maxLength={26} placeholder="Display name" />
              <Button icon="camera-outline" variant="secondary" label="Change cover" onPress={photo.choose} />
              {photo.custom ? <Button label="Restore original cover" variant="secondary" onPress={photo.reset} /> : null}
              {photo.error ? <PhotoError /> : null}
              <Button label="Done" onPress={() => setEditing(false)} />
            </View>
          ) : null}
          <View style={styles.account}>
            <AppText style={styles.hint} type="small" color="textSecondary">
              Guest entries last until reload. Sign in to keep future climbs.
            </AppText>
            <Button size="small" label="Sign in" onPress={onSignIn} />
          </View>
          <Logbook wide={wide} />
          <View style={styles.perks}>
            {PERKS.map((perk) => <Perk key={perk.title} {...perk} />)}
          </View>
          <View style={styles.buttons}>
            <ActionButton label="Create account" onPress={onCreate} primary />
            <ActionButton label="Sign in" onPress={onSignIn} />
            <AppText type="small" color="textSecondary" style={styles.center}>You can browse without an account.</AppText>
          </View>
        </View>
      </View>
    </View>
  );
}

function Perk({ band, icon, title, stacked }: (typeof PERKS)[number] & { stacked?: boolean }) {
  const tint = useTint(band);
  return (
    <View style={stacked ? styles.perkStacked : styles.perk}>
      <View style={[styles.perkIcon, { backgroundColor: tint.bg }]}>
        <Ionicons name={icon} size={22} color={tint.text} />
      </View>
      <AppText style={[styles.bold, stacked ? null : styles.flex]}>{title}</AppText>
    </View>
  );
}

function CreateAccount({ width, wide, onBack, onSignIn }: { width: number; wide: boolean; onBack: () => void; onSignIn: () => void }) {
  const signUp = useSignUp();
  const terms = usePointerHover();
  const privacy = usePointerHover();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const name = cleanUsername(username);
  const problem = name ? usernameProblem(name) : null;
  // Asked once typing pauses. An answer for an earlier spelling doesn't count for this one.
  const settled = useDebounced(name, 350);
  const answer = useUsernameAvailable(settled);
  const free = settled === name && name !== '' && !problem ? answer : undefined;
  const ready = name !== '' && !problem && free !== false && email.trim() !== '' && password.length >= PASSWORD_MIN && !signUp.isPending;
  const submit = () => ready && signUp.mutate({ email, password, username: name });
  const typed = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    signUp.reset();
  };

  if (signUp.data?.confirm) {
    return (
      <FormPage width={width} wide={wide} title="Check your email" lead={`We sent a link to ${email.trim()}. Open it to finish making your account.`} onBack={onBack}>
        <ActionButton label="Sign in" onPress={onSignIn} primary />
      </FormPage>
    );
  }
  return (
    <FormPage width={width} wide={wide} title="Create account" lead="Your username is the name on your profile." onBack={onBack}>
      <Field
        icon="person-outline"
        value={username}
        onChangeText={typed((text: string) => setUsername(text.toLowerCase()))}
        placeholder="Username"
        autoComplete="username-new"
        textContentType="username"
        maxLength={20}
        returnKeyType="next"
        end={free === true ? <Ionicons name="checkmark-circle" size={22} color={Difficulty[0].mark} /> : null}
      />
      {problem ? (
        <Help tone="bad">{problem}</Help>
      ) : free === true ? (
        <Help tone="good">{`${name} is free`}</Help>
      ) : free === false ? (
        <Help tone="bad">{`${name} is taken`}</Help>
      ) : (
        <Help>{USERNAME_HINT}</Help>
      )}
      <Field
        icon="mail-outline"
        value={email}
        onChangeText={typed(setEmail)}
        placeholder="Email"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        returnKeyType="next"
      />
      <Field
        icon="lock-closed-outline"
        secret
        value={password}
        onChangeText={typed(setPassword)}
        placeholder="Password"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      <Help>{`At least ${PASSWORD_MIN} characters`}</Help>
      {signUp.error ? <AppText role="alert" color="danger">{signUp.error.message}</AppText> : null}
      <View style={styles.submit}>
        <ActionButton busy={signUp.isPending} label={signUp.isPending ? 'Creating…' : 'Create account'} onPress={submit} disabled={!ready} primary />
      </View>
      <AppText type="small" color="textSecondary" style={styles.center}>
        By creating an account you agree to the{' '}
        <AppText
          {...terms.pointerProps}
          type="small"
          role="link"
          color={terms.hovered ? 'accent' : 'text'}
          onPress={() => router.push('/terms' as Href)}
          style={styles.inlineLink}>
          Terms
        </AppText>{' '}
        and the{' '}
        <AppText
          {...privacy.pointerProps}
          type="small"
          role="link"
          color={privacy.hovered ? 'accent' : 'text'}
          onPress={() => router.push('/privacy-policy' as Href)}
          style={styles.inlineLink}>
          Privacy policy
        </AppText>
        .
      </AppText>
      <Switch question="Already have one?" action="Sign in" onPress={onSignIn} />
    </FormPage>
  );
}

function SignIn({ width, wide, onBack, onCreate }: { width: number; wide: boolean; onBack: () => void; onCreate: () => void }) {
  const signIn = useSignIn();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const ready = email.trim() !== '' && password !== '' && !signIn.isPending;
  const submit = () => ready && signIn.mutate({ email, password });
  const typed = (set: (value: string) => void) => (value: string) => {
    set(value);
    signIn.reset();
  };
  return (
    <FormPage width={width} wide={wide} title="Sign in" onBack={onBack}>
      <Field
        icon="mail-outline"
        value={email}
        onChangeText={typed(setEmail)}
        placeholder="Email"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="username"
        returnKeyType="next"
      />
      <Field
        icon="lock-closed-outline"
        secret
        value={password}
        onChangeText={typed(setPassword)}
        placeholder="Password"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      {signIn.error ? <AppText role="alert" color="danger">{signIn.error.message}</AppText> : null}
      <View style={styles.submit}>
        <ActionButton busy={signIn.isPending} label={signIn.isPending ? 'Signing in…' : 'Sign in'} onPress={submit} disabled={!ready} primary />
      </View>
      <Switch question="New here?" action="Create account" onPress={onCreate} />
    </FormPage>
  );
}

/** A form under a dark top with a Back button, a title and, where there's something to explain, a line about it. */
function FormPage({
  width,
  wide,
  title,
  lead,
  onBack,
  children,
}: {
  width: number;
  wide: boolean;
  title: string;
  lead?: string;
  onBack: () => void;
  children: ReactNode;
}) {
  const theme = useTheme();
  const [height, setHeight] = useState(190);
  return (
    <View style={styles.flex}>
      <View style={styles.band} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
        <WallCut width={width} height={height} picWidth={Math.max(width, 760)} focusX={0.6} focusY={0.45} style={styles.formPicture} />
        <Fade
          color={VIEWER_BACKGROUND}
          stops={[
            [0, 0.92],
            [0.6, 0.6],
            [1, 0.9],
          ]}
        />
        <View style={[styles.formTop, wide && styles.column]}>
          <BackButton onPress={onBack} variant="glass" />
          <Display style={styles.formTitle}>{title}</Display>
          {lead ? <AppText style={styles.lead}>{lead}</AppText> : null}
        </View>
      </View>
      <View style={[styles.sheet, { backgroundColor: theme.background }]}>
        <View style={[styles.form, wide && styles.column]}>{children}</View>
      </View>
    </View>
  );
}

/** "Already have one? Sign in", the way from one form to the other. */
function Switch({ question, action, onPress }: { question: string; action: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <MotionPressable kind="link" role="link" onPress={onPress} style={styles.switch}>
      <AppText>
        {question} <AppText style={[styles.bold, { color: theme.accent }]}>{action}</AppText>
      </AppText>
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  bold: { fontWeight: '700' },
  center: { textAlign: 'center' },
  inlineLink: { fontWeight: '700', textDecorationLine: 'underline' },
  band: { backgroundColor: VIEWER_BACKGROUND, overflow: CLIP },
  hero: { backgroundColor: Guide.ink, overflow: CLIP },
  coverContent: {
    width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', minHeight: 254,
    justifyContent: 'space-between', gap: Spacing.four, padding: GUTTER + Spacing.one, paddingBottom: SHEET_OVERLAP + Spacing.four,
  },
  title: { color: Guide.white },
  identity: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three - Spacing.one },
  avatar: { width: TapTarget, height: TapTarget, borderRadius: TapTarget, alignItems: 'center', justifyContent: 'center', backgroundColor: Guide.lime },
  guest: { fontSize: 19, lineHeight: 25, color: Guide.white, letterSpacing: -0.7 },
  temporary: { color: Guide.white, fontWeight: '600' },
  log: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingTop: Spacing.two },
  account: { marginHorizontal: GUTTER, marginBottom: Spacing.two, flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  hint: { flex: 1, fontSize: 13, lineHeight: 18 },
  edit: { margin: GUTTER, gap: Spacing.two },
  lead: { color: OnModel.muted, fontSize: 17, lineHeight: 24, marginTop: 6 },
  // Rounded where it rides up over the dark top.
  sheet: { flex: 1, marginTop: -SHEET_OVERLAP, borderTopLeftRadius: SHEET_OVERLAP, borderTopRightRadius: SHEET_OVERLAP, paddingBottom: Spacing.four },
  perks: { paddingTop: Spacing.three, paddingHorizontal: GUTTER, gap: Spacing.three - Spacing.half },
  perk: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three - Spacing.half },
  perkStacked: { gap: Spacing.two + Spacing.half },
  perkIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  buttons: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingTop: Spacing.three + Spacing.one, paddingHorizontal: GUTTER, gap: Spacing.two },
  formPicture: { position: 'absolute', top: 0, left: 0, opacity: 0.4 },
  formTop: { paddingTop: Spacing.two, paddingHorizontal: GUTTER + Spacing.half, paddingBottom: Spacing.three + SHEET_OVERLAP },
  formTitle: { color: OnModel.text, fontSize: 32, lineHeight: 36, letterSpacing: -1.1, marginTop: Spacing.three - Spacing.half },
  form: { paddingTop: Spacing.four, paddingHorizontal: GUTTER, gap: Spacing.two + Spacing.half },
  column: { width: '100%', maxWidth: FORM_WIDTH, alignSelf: 'center' },
  submit: { marginTop: Spacing.one },
  switch: { minHeight: TapTarget, justifyContent: 'center', alignSelf: 'center', paddingVertical: Spacing.two },
});
