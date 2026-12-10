// The app's plain-words pages: the privacy policy, the terms, what a scan
// shares, and where the route data comes from. Each is a title and a few short
// headed sections, readable signed in or out.
import { Animated, Linking, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Display } from '@/ui/home/kit';
import { AppText } from '@/ui/text';
import { TopBar, usePageScroll } from '@/ui/top-bar';

export interface DocSection {
  heading: string;
  /** One paragraph each. */
  body: string[];
  /** A link under the paragraphs. */
  link?: { label: string; url: string };
}

export interface Doc {
  title: string;
  /** Like "Last updated December 2026". */
  note?: string;
  sections: DocSection[];
}

export const PRIVACY_POLICY: Doc = {
  title: 'Privacy policy',
  note: 'Last updated December 2026',
  sections: [
    {
      heading: 'What we keep',
      body: [
        'With an account: your email, your username, and your profile photo if you add one. The routes you save and the routes you mark climbed, with the day.',
        'When you send a scan: the photos, when each was taken, how the phone was held, and where you stood if you allow location. Photos you pick from your library are sent as they are, with whatever details they already hold.',
        'Your settings, like units and light or dark, stay on your device and are never sent.',
      ],
    },
    {
      heading: 'Who sees it',
      body: [
        'Only you see your profile: your climbed and saved routes, your scan history and your photo. Nobody else can, the team’s moderators included.',
        'The team sees the scans you send, so it can build the wall and tell you if a scan couldn’t be used. A published wall is shown to everyone, without your name on it.',
      ],
    },
    {
      heading: 'Where it’s kept',
      body: [
        'Accounts, profiles and scans are kept with Supabase, the service the app’s backend runs on.',
        'Route information comes from OpenBeta and the map from OpenFreeMap. Your device asks them for it directly, so they see that request, but nothing about your account.',
      ],
    },
    {
      heading: 'How long',
      body: [
        'Scan photos are deleted once the wall’s model has been made. Everything else is kept until you delete your account.',
      ],
    },
    {
      heading: 'Your choices',
      body: [
        'You can use the whole guide without an account. With one, you can download your climbed and saved routes, turn off saving where you stood, or delete your account, all under Settings, Privacy settings.',
        'Deleting your account deletes your profile, your photo, your climbed and saved routes and your scan history. Walls already made from your scans stay in the app.',
      ],
    },
    {
      heading: 'Questions',
      body: ['Report a problem, under Settings, reaches the team.'],
    },
  ],
};

export const TERMS: Doc = {
  title: 'Terms and safety',
  note: 'Last updated December 2026',
  sections: [
    {
      heading: 'Climbing is dangerous',
      body: [
        'This app is a guide, not a substitute for your own judgment, training and equipment. You climb at your own risk.',
        'Route names, grades, lengths, bolt counts and descriptions come from OpenBeta, an open database anyone can edit, and can be wrong or out of date. A wall’s 3D model shows the rock as it was when it was photographed. Rock changes, and so do bolts and anchors. Check everything yourself at the wall.',
      ],
    },
    {
      heading: 'Your scans',
      body: [
        'Only send photos you took yourself, or have permission to share. By sending a scan you let the team make a 3D model from it and show that model to everyone in the app.',
        'The team may decide not to use a scan, and will tell you why.',
      ],
    },
    {
      heading: 'Your account',
      body: [
        'One account per person. Keep your password to yourself, and pick a username you’d be happy for others to see one day.',
        'The team can remove an account that’s used to send photos that aren’t of a wall, or to harm the app or other people.',
      ],
    },
    {
      heading: 'The app',
      body: [
        'Climbing Routes is a student project at Utah State University. It’s provided as it is, with no promise that it’s complete, correct or always available, and it may change or end.',
      ],
    },
  ],
};

export const SCAN_DATA: Doc = {
  title: 'What a scan shares',
  sections: [
    {
      heading: 'What goes to the team',
      body: [
        'Your photos go to the Climbing Routes team, who make them into the wall’s 3D model and then delete them.',
        'With photos you take in the app, the time, how the phone was held and where you stood are saved with each one, so the team can find and build the wall. You can turn the location off under Privacy settings.',
        'Photos you pick from your library are sent exactly as they are, with whatever details they already hold.',
      ],
    },
    {
      heading: 'What happens next',
      body: [
        'Once a scan is uploaded it’s deleted from your phone. Photos you picked from your library stay there.',
        'The finished model, with its routes drawn on, is shown to everyone in the app, without your name on it.',
      ],
    },
  ],
};

export const ROUTE_DATA: Doc = {
  title: 'Route data',
  sections: [
    {
      heading: 'Routes and areas',
      body: [
        'Every route, grade and area in the app comes from OpenBeta, a free and open climbing database that climbers keep up to date. Its data is in the public domain (CC0).',
        'If a route is missing or wrong, fixing it on OpenBeta fixes it here too.',
      ],
      link: { label: 'Open openbeta.io', url: 'https://openbeta.io' },
    },
    {
      heading: 'The map',
      body: ['The map is drawn by OpenFreeMap from OpenStreetMap data, © OpenStreetMap contributors.'],
    },
    {
      heading: '3D walls',
      body: ['The 3D walls are made by the Climbing Routes team from photos that climbers send in with the app.'],
    },
  ],
};

/** One of the pages above, as a scrolling page. */
export function DocPage({ doc }: { doc: Doc }) {
  const theme = useTheme();
  const safe = useSafeAreaInsets();
  const page = usePageScroll();
  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      {/* With nowhere to go back to, as when opened from a link, Back goes to Profile, which links here signed in or out. */}
      <TopBar title={doc.title} scrollY={page.scrollY} up="/(tabs)/profile" />
      <Animated.ScrollView {...page} contentContainerStyle={[styles.page, { paddingBottom: Spacing.five + safe.bottom }]}>
        <DocBody doc={doc} />
      </Animated.ScrollView>
    </View>
  );
}

/** The page's words, for placing inside another layout. */
export function DocBody({ doc }: { doc: Doc }) {
  const theme = useTheme();
  return (
    <View style={styles.body}>
      <View>
        <Display style={styles.title}>{doc.title}</Display>
        {doc.note ? (
          <AppText type="small" color="textSecondary">
            {doc.note}
          </AppText>
        ) : null}
      </View>
      {doc.sections.map((section) => (
        <View key={section.heading} style={styles.section}>
          <AppText style={styles.heading}>{section.heading}</AppText>
          {section.body.map((paragraph) => (
            <AppText key={paragraph} color="textSecondary">
              {paragraph}
            </AppText>
          ))}
          {section.link ? (
            <Pressable role="link" onPress={() => Linking.openURL(section.link!.url)} hitSlop={8}>
              <AppText style={[styles.link, { color: theme.accent }]}>{section.link.label}</AppText>
            </Pressable>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  page: { width: '100%', maxWidth: 640, alignSelf: 'center', padding: Spacing.three + Spacing.one },
  body: { gap: Spacing.three + Spacing.one },
  title: { fontSize: 28, lineHeight: 32, letterSpacing: -0.9 },
  section: { gap: Spacing.two },
  heading: { fontWeight: '700' },
  link: { fontWeight: '700' },
});
