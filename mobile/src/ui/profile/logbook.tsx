import { useLocalSearchParams, useNavigation } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { gradeFromText } from '@/core/grades';
import { useMyScans } from '@/data/captures';
import { useClimbedRoutes, useSavedRoutes } from '@/data/logbook';
import { useTheme } from '@/hooks/use-theme';
import { Display } from '@/ui/kit';
import { ClimbedTab, hardest } from '@/ui/profile/climbed';
import { SavedTab } from '@/ui/profile/saved';
import { ScansTab } from '@/ui/profile/scans';
import { type ProfileTab, ProfileTabs } from '@/ui/profile/tabs';
import { AppText } from '@/ui/text';

export function Logbook({ userId, wide }: { userId?: string; wide: boolean }) {
  const theme = useTheme();
  const { list } = useLocalSearchParams<{ list?: string }>();
  const navigation = useNavigation<{ setParams(params: { list?: string }): void }>();
  const tab: ProfileTab = list === 'saved' || list === 'climbed' || (userId && list === 'scans') ? list : userId ? 'climbed' : 'saved';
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
  return (
    <>
      <View style={styles.stats}>
        {stats.map(([title, value], index) => (
          <View key={title} style={[styles.stat, index > 0 && { borderLeftWidth: 1, borderColor: theme.border }]}>
            <Display style={styles.value} numberOfLines={1} adjustsFontSizeToFit>{value ?? '–'}</Display>
            <AppText color="textSecondary" style={styles.label}>{title}</AppText>
          </View>
        ))}
      </View>
      <ProfileTabs value={tab} counts={counts} onChange={(next) => navigation.setParams({ list: next })} guest={!userId} />
      {tab === 'climbed' ? <ClimbedTab wide={wide} /> : tab === 'saved' ? <SavedTab /> : <ScansTab />}
    </>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', marginHorizontal: Spacing.three, marginTop: Spacing.two, marginBottom: Spacing.four },
  stat: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.one },
  value: { maxWidth: '100%', fontSize: 30, lineHeight: 40, letterSpacing: -1.2 },
  label: { fontSize: 13, textAlign: 'center', fontWeight: '600', lineHeight: 19 },
});
