import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing, TapTarget } from '@/constants/theme';
import { ROOT_AREA } from '@/core/config';
import { hasFilters } from '@/core/filters';
import { MIN_QUERY_LENGTH } from '@/core/search';
import { useFilters } from '@/data/filters';
import { useUserLocation } from '@/data/location';
import { shownArea, useArea, useChildStats, useSearch } from '@/data/queries';
import { useDebounced } from '@/hooks/use-debounced';
import { useGuideLayout } from '@/hooks/use-guide-layout';
import { useTheme } from '@/hooks/use-theme';
import { climbCount, Message, SkeletonRows } from '@/ui/components';
import { FilterBar } from '@/ui/filters';
import { GuideTitle, SectionLink } from '@/ui/guide/controls';
import { FavoriteCard, FavoriteList } from '@/ui/guide/discover';
import { GuidePlace } from '@/ui/guide/place';
import { SearchField } from '@/ui/guide/search-field';
import { Headline } from '@/ui/kit';
import { HoverShift, MotionPressable } from '@/ui/motion';
import { useHrefs } from '@/ui/nav';
import { AppText } from '@/ui/text';

const codes: Record<string, string> = {
  Alabama: 'AL', Alaska: 'AK', Arizona: 'AZ', Arkansas: 'AR', California: 'CA', Colorado: 'CO', Connecticut: 'CT',
  Delaware: 'DE', Florida: 'FL', Georgia: 'GA', Hawaii: 'HI', Idaho: 'ID', Illinois: 'IL', Indiana: 'IN', Iowa: 'IA',
  Kansas: 'KS', Kentucky: 'KY', Louisiana: 'LA', Maine: 'ME', Maryland: 'MD', Massachusetts: 'MA', Michigan: 'MI',
  Minnesota: 'MN', Mississippi: 'MS', Missouri: 'MO', Montana: 'MT', Nebraska: 'NE', Nevada: 'NV', 'New Hampshire': 'NH',
  'New Jersey': 'NJ', 'New Mexico': 'NM', 'New York': 'NY', 'North Carolina': 'NC', 'North Dakota': 'ND', Ohio: 'OH',
  Oklahoma: 'OK', Oregon: 'OR', Pennsylvania: 'PA', 'Rhode Island': 'RI', 'South Carolina': 'SC', 'South Dakota': 'SD',
  Tennessee: 'TN', Texas: 'TX', Utah: 'UT', Vermont: 'VT', Virginia: 'VA', Washington: 'WA', 'West Virginia': 'WV',
  Wisconsin: 'WI', Wyoming: 'WY', 'District of Columbia': 'DC', 'Puerto Rico': 'PR',
};

export function Explore() {
  const safe = useSafeAreaInsets();
  const theme = useTheme();
  const hrefs = useHrefs();
  const { wide, gutter, gap, navInset } = useGuideLayout();
  const [text, setText] = useState('');
  const [all, setAll] = useState(false);
  const root = useArea(ROOT_AREA.uuid);
  const stats = useChildStats(ROOT_AREA.uuid);
  const filters = useFilters();
  const { location } = useUserLocation();
  const query = text.trim().toLowerCase();
  const settled = useDebounced(query, 200);
  const results = useSearch(settled);
  const states = (root.data?.children ?? []).filter((s) =>
    shownArea(s, stats?.[s.uuid] ?? null, filters, location) &&
    (s.name.toLowerCase().includes(query) || codes[s.name]?.toLowerCase() === query));
  const places = results.data?.areas.filter((p) => !states.some((s) => s.uuid === p.uuid)) ?? [];
  const searching = query.length >= MIN_QUERY_LENGTH;
  const heading = (
    <View style={{ gap: wide ? Spacing.three : Spacing.one }}>
      <GuideTitle title="Explore" wide={wide} />
      <SearchField area pill value={text} onChange={setText} />
      {hasFilters(filters) ? <FilterBar chipsOnly /> : null}
    </View>
  );
  const list = (
    <View>
      <View style={styles.line}>
        <Headline style={[styles.heading, wide && { fontSize: 25 }]}>{query ? 'Places' : 'States'}</Headline>
        {!query && states.length > 5 ? <SectionLink label={all ? 'Show fewer' : 'All states'} onPress={() => setAll(!all)} /> : null}
      </View>
      {root.isPending ? <SkeletonRows /> : null}
      {root.error && !root.data ? <Message title="Couldn’t load states" detail={root.error.message} onRetry={() => root.refetch()} /> : null}
      {states.slice(0, query || all ? undefined : 5).map((s) => (
        <MotionPressable key={s.uuid} role="link" kind="row" onPress={() => router.push(hrefs.area(s.uuid, s.isLeaf))}
          style={({ hovered }) => [styles.row, { borderColor: theme.border }, wide && { minHeight: 74 },
            hovered && { backgroundColor: theme.backgroundElement }]}>
          <View style={[styles.code, { backgroundColor: theme.backgroundElement }]}>
            <AppText color="accent" style={styles.abbr}>{codes[s.name] ?? s.name.slice(0, 2).toUpperCase()}</AppText>
          </View>
          <AppText style={styles.name}>{s.name}</AppText>
          <AppText color="textSecondary" style={styles.count}>{climbCount(s.totalClimbs)}</AppText>
          <HoverShift x={2}><Ionicons name="chevron-forward" size={16} color={theme.textSecondary} /></HoverShift>
        </MotionPressable>
      ))}
      {searching && results.error ? <Message title="Area search failed" detail={results.error.message} onRetry={() => results.refetch()} /> : null}
      {searching && (results.isFetching || settled !== query) ? <SkeletonRows count={2} /> : null}
      {searching && settled === query && !results.isFetching ? places.map((place) => (
        <GuidePlace key={place.uuid} place={place} detail={place.path.slice(-2).join(' › ')} />
      )) : null}
      {root.data && !states.length && (!searching || (results.data && !places.length)) ?
        <AppText color="textSecondary">{query ? 'No matching places. Try another name.' : 'No states match your filters.'}</AppText> : null}
    </View>
  );
  return (
    <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
      refreshControl={<RefreshControl refreshing={root.isRefetching} onRefresh={() => { root.refetch(); }} />}
      contentContainerStyle={{ paddingHorizontal: gutter, paddingTop: wide ? 44 : safe.top + 12, paddingBottom: 44 + navInset }}>
      {wide ? (
        <View style={{ flexDirection: 'row', gap }}>
          <View style={styles.column}>{heading}{list}</View>
          <View style={styles.column}><FavoriteCard /><FavoriteList /></View>
        </View>
      ) : (
        <View style={{ gap: Spacing.two }}>
          {heading}
          {!query ? <FavoriteCard /> : null}
          {list}
          {!query ? <FavoriteList /> : null}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  column: { flex: 1, gap: Spacing.three },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: TapTarget },
  heading: { fontSize: 22, lineHeight: 30, letterSpacing: -0.9 },
  row: { minHeight: TapTarget, flexDirection: 'row', gap: Spacing.three - 4, alignItems: 'center', borderBottomWidth: 1 },
  code: { width: 36, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  abbr: { fontSize: 12, lineHeight: 18, fontWeight: '700' },
  name: { flex: 1, fontWeight: '700', fontSize: 16, letterSpacing: -0.3 },
  count: { fontSize: 13, lineHeight: 18 },
});
