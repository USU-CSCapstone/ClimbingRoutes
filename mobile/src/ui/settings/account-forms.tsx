import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useChangeEmail } from '@/data/account';
import { useChangePassword, useSession } from '@/data/auth';
import { Field, Help } from '@/ui/profile/kit';
import { ActionButton } from '@/ui/scan/controls';
import { AppText } from '@/ui/text';

/** The shortest password the server takes. */
const PASSWORD_MIN = 6;

/** The account's email, and a box to change it. */
export function EmailForm() {
  const { session } = useSession();
  const changeEmail = useChangeEmail();
  const [email, setEmail] = useState('');
  const current = session?.user.email ?? '';
  const wanted = email.trim().toLowerCase();
  const ready = wanted !== '' && wanted !== current.toLowerCase() && wanted.includes('@') && !changeEmail.isPending;
  const submit = () => ready && changeEmail.mutate(email, { onSuccess: (result) => !result.confirm && setEmail('') });

  return (
    <View style={styles.form}>
      <View>
        <AppText type="small" color="textSecondary">
          Your email now
        </AppText>
        <AppText>{current}</AppText>
      </View>
      <Field
        icon="mail-outline"
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          changeEmail.reset();
        }}
        placeholder="New email"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      {changeEmail.error ? (
        <Help tone="bad">{changeEmail.error.message}</Help>
      ) : changeEmail.data?.confirm ? (
        <Help tone="good">{`Almost done. Open the link we sent to ${wanted} to finish. Until then, ${current} still signs you in.`}</Help>
      ) : changeEmail.isSuccess ? (
        <Help tone="good">Your email is changed.</Help>
      ) : (
        <Help>You sign in with this, so use one you can get into.</Help>
      )}
      <ActionButton busy={changeEmail.isPending} label={changeEmail.isPending ? 'Changing…' : 'Change email'} onPress={submit} disabled={!ready} primary />
    </View>
  );
}

/** A new password, typed twice. The account stays signed in. */
export function PasswordForm() {
  const changePassword = useChangePassword();
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const problem =
    password !== '' && password.length < PASSWORD_MIN
      ? `At least ${PASSWORD_MIN} characters`
      : again !== '' && again !== password
        ? 'The two don’t match yet'
        : null;
  const ready = password.length >= PASSWORD_MIN && again === password && !changePassword.isPending;

  function submit() {
    if (!ready) return;
    changePassword.mutate(password, {
      onSuccess: () => {
        setPassword('');
        setAgain('');
      },
    });
  }
  const typed = (set: (text: string) => void) => (text: string) => {
    set(text);
    changePassword.reset();
  };

  return (
    <View style={styles.form}>
      <Field
        icon="lock-closed-outline"
        secret
        value={password}
        onChangeText={typed(setPassword)}
        placeholder="New password"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
      />
      <Field
        icon="lock-closed-outline"
        secret
        value={again}
        onChangeText={typed(setAgain)}
        placeholder="New password again"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      {changePassword.error ? (
        <Help tone="bad">{changePassword.error.message}</Help>
      ) : problem ? (
        <Help tone="bad">{problem}</Help>
      ) : changePassword.isSuccess ? (
        <Help tone="good">Your password is changed.</Help>
      ) : (
        <Help>{`At least ${PASSWORD_MIN} characters. You stay signed in.`}</Help>
      )}
      <ActionButton busy={changePassword.isPending} label={changePassword.isPending ? 'Changing…' : 'Change password'} onPress={submit} disabled={!ready} primary />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: Spacing.two + Spacing.half },
});
