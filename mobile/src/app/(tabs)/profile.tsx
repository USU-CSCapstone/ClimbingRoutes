import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import type { Capture } from '@/core/database';
import type { Scan } from '@/core/capture';
import { useProfile, useSession, useSignIn, useSignOut } from '@/data/auth';
import { useMyCaptures } from '@/data/captures';
import { useArea } from '@/data/queries';
import { useScans } from '@/data/scans';
import { supabaseConfigured } from '@/data/supabase';
import { allowsCellular, setAllowsCellular, useUploadProgress } from '@/data/uploads';
import { useTheme } from '@/hooks/use-theme';
import { Button, Card, contentWidth, IconTile, LinkRow, Loading, Message, PageTitle, SectionHeader } from '@/ui/components';
import { Display } from '@/ui/kit';
import { CAPTURE_STATUS, uploadText } from '@/ui/scan/upload-status';
import { AppText } from '@/ui/text';

export default function ProfileScreen() {
  const { session, loading } = useSession();

  let body;
  if (!supabaseConfigured) {
    body = (
      <Message
        icon="person-circle-outline"
        title="Accounts aren't set up yet"
        detail="Add the Supabase project URL and publishable key to src/core/config.ts."
      />
    );
  } else if (loading) {
    body = <Loading />;
  } else if (session) {
    body = <SignedIn email={session.user.email ?? 'Signed in'} userId={session.user.id} />;
  } else {
    body = <SignInForm />;
  }

  return (
    <SafeAreaView style={styles.flex} edges={['top']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {body}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function SignedIn({ email, userId }: { email: string; userId: string }) {
  const theme = useTheme();
  const signOut = useSignOut();
  const { profile, error, refetch } = useProfile();
  return (
    <View style={styles.page}>
      <ScrollView style={styles.flex} contentContainerStyle={styles.scroll}>
        <PageTitle>Profile</PageTitle>
        <Card style={styles.account}>
          <View style={[styles.avatar, { backgroundColor: theme.text }]}>
            <Display style={[styles.initial, { color: theme.background }]}>{email.slice(0, 1).toUpperCase()}</Display>
          </View>
          <View style={styles.flex}>
            <AppText color="textSecondary" style={styles.small}>
              Signed in as
            </AppText>
            <AppText numberOfLines={1} style={styles.bold}>
              {email}
            </AppText>
          </View>
        </Card>
        {error ? (
          <View style={styles.notice}>
            <AppText color="danger">{error.message}</AppText>
            <Button label="Try again" onPress={() => refetch()} variant="secondary" />
          </View>
        ) : null}
        {profile?.is_moderator ? (
          Platform.OS === 'web' ? (
            <View style={styles.tools}>
              <LinkRow
                href="/moderate"
                leading={<IconTile icon="construct-outline" />}
                title="Moderator tools"
                subtitle="Review models and draw routes"
                divider={false}
              />
            </View>
          ) : (
            <AppText type="small" color="textSecondary" style={styles.notice}>
              Moderator tools are in the web app. Open it in a browser on a laptop.
            </AppText>
          )
        ) : null}
        {Platform.OS === 'web' ? null : <UploadSettings />}
        <YourScans userId={userId} />
      </ScrollView>
      {signOut.error ? <AppText color="danger">{signOut.error.message}</AppText> : null}
      <Button label="Sign out" icon="log-out-outline" busy={signOut.isPending} onPress={() => signOut.mutate()} variant="secondary" />
    </View>
  );
}

function UploadSettings() {
  const [cellular, setCellular] = useState(allowsCellular);
  return (
    <Card style={styles.setting}>
      <View style={styles.flex}>
        <AppText style={styles.bold}>Upload scans over cellular</AppText>
        <AppText type="small" color="textSecondary">
          {cellular ? 'Uploads start on any connection' : 'Uploads wait for Wi-Fi. A scan is 50–200 MB'}
        </AppText>
      </View>
      <Switch
        value={cellular}
        onValueChange={(on) => {
          setCellular(on);
          setAllowsCellular(on);
        }}
      />
    </Card>
  );
}

/** Scans uploading from this phone, then this account's uploaded ones and where each is. */
function YourScans({ userId }: { userId: string }) {
  const uploading = useScans().filter((s) => s.status === 'uploading');
  const captures = useMyCaptures(userId);
  if (!uploading.length && !captures.data?.length && !captures.error) return null;
  return (
    <View style={styles.scans}>
      <SectionHeader title="Your scans" />
      {uploading.map((scan) => (
        <UploadingRow key={scan.id} scan={scan} />
      ))}
      {captures.error ? <AppText color="danger">{captures.error.message}</AppText> : null}
      {captures.data?.map((capture) => (
        <CaptureRow key={capture.id} capture={capture} />
      ))}
    </View>
  );
}

function UploadingRow({ scan }: { scan: Scan }) {
  const progress = useUploadProgress(scan.id);
  return <ScanRow wallUuid={scan.wallUuid} status={uploadText(progress)} failed={progress?.state === 'failed'} />;
}

function CaptureRow({ capture }: { capture: Capture }) {
  const reason = capture.status === 'failed' && capture.failure_reason ? `: ${capture.failure_reason}` : '';
  return <ScanRow wallUuid={capture.wall_uuid} status={CAPTURE_STATUS[capture.status] + reason} failed={capture.status === 'failed'} />;
}

function ScanRow({ wallUuid, status, failed }: { wallUuid: string; status: string; failed: boolean }) {
  const area = useArea(wallUuid);
  return (
    <View style={styles.scanRow}>
      <IconTile icon={failed ? 'alert-circle-outline' : 'camera-outline'} />
      <View style={styles.flex}>
        <AppText style={styles.bold}>{area.data?.name ?? 'Wall'}</AppText>
        <AppText type="small" color={failed ? 'danger' : 'textSecondary'}>
          {status}
        </AppText>
      </View>
    </View>
  );
}

function SignInForm() {
  const theme = useTheme();
  const signIn = useSignIn();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const ready = email.trim() !== '' && password !== '' && !signIn.isPending;
  const submit = () => ready && signIn.mutate({ email, password });
  const input = [styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }];

  return (
    <View style={styles.page}>
      <PageTitle>Profile</PageTitle>
      <View style={styles.welcome}>
        <View style={[styles.welcomeIcon, { backgroundColor: theme.backgroundElement }]}>
          <Ionicons name="person" size={30} color={theme.accent} />
        </View>
        <Display style={styles.welcomeTitle}>Sign in</Display>
        <AppText color="textSecondary" style={styles.welcomeText}>
          Team accounts only for now. You can browse everything without one.
        </AppText>
      </View>
      <View style={styles.form}>
        <TextInput
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            signIn.reset();
          }}
          placeholder="Email"
          placeholderTextColor={theme.textSecondary}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          keyboardType="email-address"
          textContentType="username"
          returnKeyType="next"
          style={input}
        />
        <TextInput
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            signIn.reset();
          }}
          placeholder="Password"
          placeholderTextColor={theme.textSecondary}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={submit}
          style={input}
        />
        {signIn.error ? <AppText color="danger">{signIn.error.message}</AppText> : null}
        <Button label="Sign in" busy={signIn.isPending} disabled={!ready} onPress={submit} style={styles.submit} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  // Controls sit at the bottom so they're reachable one-handed.
  page: { flex: 1, ...contentWidth, padding: Spacing.three, gap: Spacing.three },
  form: { gap: Spacing.two + Spacing.half },
  welcome: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  welcomeIcon: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.two },
  welcomeTitle: { fontSize: 24, lineHeight: 29, letterSpacing: -0.6 },
  welcomeText: { fontSize: 16, lineHeight: 22, textAlign: 'center', maxWidth: 320 },
  account: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three - Spacing.one, marginTop: Spacing.three },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  initial: { fontSize: 22, lineHeight: 26 },
  small: { fontSize: 14, lineHeight: 18 },
  tools: { marginTop: Spacing.three, marginHorizontal: -Spacing.three },
  notice: { marginTop: Spacing.three, gap: Spacing.two },
  scroll: { gap: Spacing.one, paddingBottom: Spacing.three },
  setting: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, marginTop: Spacing.three },
  scans: { marginTop: Spacing.four, gap: Spacing.one },
  scanRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: Spacing.two },
  bold: { fontWeight: '600' },
  input: { height: 54, borderRadius: 27, paddingHorizontal: Spacing.four - Spacing.one, fontSize: 17 },
  submit: { marginTop: Spacing.one },
});
