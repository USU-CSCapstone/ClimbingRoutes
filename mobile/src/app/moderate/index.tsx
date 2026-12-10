import { Redirect } from 'expo-router';

/** /moderate has no page of its own: the moderator's lists are on the Profile tab. */
export default function ModerateIndex() {
  return <Redirect href="/(tabs)/profile" />;
}
