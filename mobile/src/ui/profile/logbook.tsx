import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Spacing, TapTarget } from '@/constants/theme';
import type { Profile } from '@/core/database';
import { monthAndYear } from '@/core/days';
import { gradeFromText } from '@/core/grades';
import { useMyScans } from '@/data/captures';
import { useCoverPhoto } from '@/data/guide-prefs';
import { useClimbedRoutes, useSavedRoutes } from '@/data/logbook';
import { useGuideLayout } from '@/hooks/use-guide-layout';
import { useTheme } from '@/hooks/use-theme';
import { Cover } from '@/ui/guide/media';
import { CLIP, Headline } from '@/ui/kit';
import { MotionPressable } from '@/ui/motion';
import { Avatar } from '@/ui/profile/avatar';
import { ClimbedTab, hardest } from '@/ui/profile/climbed';
import { SavedTab } from '@/ui/profile/saved';
import { ScansTab } from '@/ui/profile/scans';
import { type ProfileTab, ProfileTabs } from '@/ui/profile/tabs';
import { AppText } from '@/ui/text';

interface Props {
  userId?: string;
  profile?: Profile;
  name: string;
  action: string;
  onEdit: () => void;
  editor?: ReactNode;
  children?: ReactNode;
}

/** A climber's identity and stats sit beside their lists on a laptop and above them on a phone. */
export function Logbook({ userId, profile, name, action, onEdit, editor, children }: Props) {
  const theme = useTheme();
  const cover = useCoverPhoto('profile');
  const { wide, width, height, gutter, gap } = useGuideLayout();
  const { list } = useLocalSearchParams<{ list?: string }>();
  const navigation = useNavigation<{ setParams(params: { list?: string }): void }>();
  const tab: ProfileTab = list === 'climbed' || (userId && list === 'scans') ? list : 'saved';
  const climbs = useClimbedRoutes().data;
  const counts = {
    climbed: climbs?.length,
    saved: useSavedRoutes().data?.length,
    scans: useMyScans(userId).data?.length,
  };
  const top = hardest((climbs ?? []).map((r) => gradeFromText(r.grade)));
  const walls = climbs && new Set(climbs.map((r) => r.wall_uuid)).size;
  const stats = [
    [counts.climbed === 1 ? 'Route climbed' : 'Routes climbed', counts.climbed],
    [walls === 1 ? 'Wall' : 'Walls', walls],
    ['Top grade', top],
  ] as const;
  const size = wide ? 78 : 52;

  return (
    <View style={[{ paddingHorizontal: gutter, paddingBottom: 40, paddingTop: wide ? Math.min(72, height * 0.065) : 22 },
      wide && { flexDirection: 'row', gap: gap * 1.4 }]}>
      <View style={wide && { flex: 0.59 }}>
        <View style={[styles.image, { height: wide ? Math.max(155, Math.min(205, height * 0.2)) : Math.min(150, width * 0.26) }]}>
          <Cover kind={profile ? 'profile' : 'guest'} photo={cover.uri} />
        </View>
        <View style={[styles.avatar, { width: size + 8, height: size + 8, marginTop: -size / 2 - 4, backgroundColor: theme.selected, borderColor: theme.background }]}>
          {profile ? <Avatar profile={profile} name={name} size={size} /> :
            <Svg width={size * 0.45} height={size * 0.45} viewBox="0 0 24 24">
              <Path d="M2 19 10 5l4 7 3-5 6 12H2ZM7 11l2 1 2-2" fill="none" stroke={theme.accent} strokeWidth={1.8} strokeLinejoin="round" />
            </Svg>}
        </View>
        <View style={styles.identity}>
          <Headline numberOfLines={2} adjustsFontSizeToFit style={[styles.name, wide && { fontSize: 33, lineHeight: 41 }]}>{name}</Headline>
          <MotionPressable role="button" kind="link" onPress={onEdit} style={styles.edit}
            accessibilityLabel={profile ? 'Account settings' : action === 'Edit' ? 'Edit temporary profile' : action}>
            <Ionicons name={profile ? 'settings-outline' : 'pencil-outline'} size={17} color={theme.accent} />
            <AppText type="small" color="accent" style={styles.action}>{action}</AppText>
          </MotionPressable>
        </View>
        {profile ? <AppText color="textSecondary" style={styles.joined} type="small">
          {profile.username ? 'Member since ' + monthAndYear(profile.created_at, false) : 'Pick a username in Settings'}
        </AppText> : null}
        {editor}
        <View style={[styles.stats, { borderColor: theme.border, paddingVertical: wide ? Spacing.five : Spacing.four, marginVertical: Spacing.two }]}>
          {stats.map(([title, value]) => (
            <View key={title} style={styles.stat}>
              <AppText serif style={[styles.value, wide && { fontSize: 30 }]} numberOfLines={1} adjustsFontSizeToFit>{value ?? '–'}</AppText>
              <AppText color="textSecondary" style={styles.label}>{title}</AppText>
            </View>
          ))}
        </View>
        {children}
      </View>
      <View style={wide ? { flex: 1 } : { marginTop: Spacing.four }}>
        <Headline style={wide && { fontSize: 44, lineHeight: 52, marginBottom: Spacing.three }}>My logbook</Headline>
        <View style={{ marginVertical: Spacing.two }}>
          <ProfileTabs value={tab} counts={counts} onChange={(next) => navigation.setParams({ list: next })} guest={!userId} />
        </View>
        {tab === 'climbed' ? <ClimbedTab wide={width > 1340} /> : tab === 'saved' ? <SavedTab /> : <ScansTab />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  image: { borderRadius: 16, overflow: CLIP },
  avatar: { marginLeft: Spacing.three, borderRadius: 50, borderWidth: 4, alignItems: 'center', justifyContent: 'center' },
  identity: { flexDirection: 'row', alignItems: 'center', marginTop: 0 },
  name: { flex: 1, fontSize: 26, lineHeight: 34, letterSpacing: -1 },
  edit: { flexDirection: 'row', gap: 5, minHeight: TapTarget, alignItems: 'center' },
  action: { fontWeight: '700', fontSize: 13 },
  joined: { paddingBottom: Spacing.three },
  stats: { flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, gap: Spacing.two },
  stat: { flex: 1, justifyContent: 'center' },
  value: { maxWidth: '100%', fontSize: 25, lineHeight: 34, letterSpacing: -0.9 },
  label: { fontSize: 12, lineHeight: 18 },
});
