import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, SectionList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing, TapTarget } from '@/constants/theme';
import { hasFilters, matchesClimb } from '@/core/filters';
import { GRADE_CHECK_LIMIT, MIN_QUERY_LENGTH } from '@/core/search';
import { useFilters } from '@/data/filters';
import { useUserLocation } from '@/data/location';
import { shownArea, useArea, useSearch } from '@/data/queries';
import { useDebounced } from '@/hooks/use-debounced';
import { useGuideLayout } from '@/hooks/use-guide-layout';
import { useTheme } from '@/hooks/use-theme';
import { Button, count, Message, SkeletonRows } from '@/ui/components';
import { FilterBar } from '@/ui/filters';
import { GuideTitle, SectionLink, UnderlineTabs } from '@/ui/guide/controls';
import { useCanyonWalls } from '@/ui/guide/discover';
import { CANYON } from '@/ui/guide/media';
import { gradeRange } from '@/ui/guide/place';
import { SearchField, useGuideSearch } from '@/ui/guide/search-field';
import { asWall, type Result, SearchPreview, SearchRow } from '@/ui/guide/search-results';
import { FEATURED_ROUTES, FEATURED_WALL } from '@/ui/home/featured-wall';
import { AppText } from '@/ui/text';

const categories = ['All', 'Areas', 'Walls', 'Routes'] as const;
type Category = (typeof categories)[number];
type Section = { title: Category; data: Result[]; total?: number };

function useFeatured(all: boolean) {
  const { area, walls, stats } = useCanyonWalls();
  const wall = useArea(FEATURED_WALL.uuid);
  const filters = useFilters();
  const { location } = useUserLocation();
  const canyon = area.data;
  const climbs = wall.data && shownArea(wall.data, null, filters, location)
    ? wall.data.climbs.filter((c) => matchesClimb(c, filters)) : [];
  const order = (name: string) => {
    const index = FEATURED_ROUTES.findIndex((route) => route.name === name);
    return index >= 0 ? index : FEATURED_ROUTES.length;
  };
  const sections: Section[] = [
    { title: 'Areas', data: canyon ? [{ kind: 'area', ...CANYON, name: CANYON.name + ', Utah',
      path: ['Utah'], totalClimbs: canyon.totalClimbs, isLeaf: false }] : [] },
    { title: 'Walls', total: walls.length, data: walls.slice(0, all ? 2 : undefined).map(asWall) },
    { title: 'Routes', total: climbs.length, data: climbs.sort((a, b) => order(a.name) - order(b.name))
      .slice(0, all ? 3 : undefined).map((c) => ({ ...c, kind: 'climb', wallUuid: FEATURED_WALL.uuid, path: [CANYON.name, FEATURED_WALL.name] })) },
  ];
  function detail(result: Result) {
    if (result.kind !== 'area') return;
    if (result.uuid === CANYON.uuid) return count(canyon?.children.filter((c) => c.isLeaf).length ?? 0, 'wall');
    return gradeRange(stats?.[result.uuid]) ?? '';
  }
  return { sections, detail, pending: area.isPending || wall.isPending, error: area.error ?? wall.error,
    retry: () => { area.refetch(); wall.refetch(); } };
}

export function SearchScreen() {
  const theme = useTheme();
  const safe = useSafeAreaInsets();
  const { wide, gutter, width, gap } = useGuideLayout();
  const { q } = useLocalSearchParams<{ q?: string }>();
  const navigation = useNavigation<{ setParams(params: { q?: string }): void }>();
  const { text, setText } = useGuideSearch();
  const [category, setCategory] = useState<Category>('All');
  const [hover, setHover] = useState<string | null>(null);
  const [seenQuery, setSeenQuery] = useState(q);
  if (seenQuery !== q) {
    setSeenQuery(q);
    if (q !== undefined) setCategory('All');
  }
  useEffect(() => {
    if (q !== undefined) {
      setText(q);
      navigation.setParams({ q: undefined });
    }
  }, [q, navigation, setText]);
  const query = useDebounced(text, 200);
  const search = useSearch(query);
  const featured = useFeatured(category === 'All');
  const filtered = hasFilters(useFilters());
  const ready = query.trim().length >= MIN_QUERY_LENGTH;
  const areas = search.data?.areas ?? [];
  const places: Section[] = [
    { title: 'Areas', data: areas.filter((a) => !a.isLeaf) },
    { title: 'Walls', data: areas.filter((a) => a.isLeaf) },
  ];
  if (areas[0]?.isLeaf) places.reverse();
  const routes: Section = { title: 'Routes', data: search.data?.climbs ?? [] };
  const matches = search.data?.best === 'areas' ? [...places, routes] : [routes, ...places];
  const sections = (ready ? matches : featured.sections)
    .filter((s) => s.data.length && (category === 'All' || category === s.title));
  const results = sections.flatMap((s) => s.data);
  // Avoid fetching the wall for every row the pointer crosses.
  const hovered = useDebounced(hover, 120);
  const preview = results.find((r) => r.uuid === hovered) ?? (!ready ? results.find((r) => r.uuid === FEATURED_WALL.uuid) : null) ?? results[0];
  const partial = "We checked " + GRADE_CHECK_LIMIT.toLocaleString() + " routes. Some matches may be missing. Narrow your search with a name or filter.";
  const error = ready ? search.error : featured.error;
  const loading = ready ? !search.data && search.isFetching : featured.pending;
  const empty = loading ? <SkeletonRows /> : error ? (
    <Message title="Search failed" detail={error.message} onRetry={ready ? () => search.refetch() : featured.retry} />
  ) : (
    <Message icon="search-outline" title="No matches" detail={category !== 'All' ? 'Try All to see other matches.'
      : search.data?.partial ? partial : filtered ? 'Try changing your filters.' : 'Try another name or grade.'} />
  );
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.page, { paddingHorizontal: wide ? Math.max(gutter, (width - 1120) / 2) : gutter, paddingTop: wide ? 28 : safe.top + 9 }]}>
      <GuideTitle title="Search" wide={wide} />
      {!wide ? <SearchField value={text} onChange={setText} /> : null}
      {filtered ? <FilterBar chipsOnly /> : null}
      <View style={[styles.content, { gap: wide ? gap * 0.8 : 0, paddingTop: wide ? Spacing.three : 0 }]}>
        <View style={styles.flex}>
          <View style={styles.categories}>
            <View style={styles.flex}>
              <UnderlineTabs search items={categories.map((key) => ({ key, label: key }))} value={category} onPick={setCategory} />
            </View>
            {search.isFetching ? <ActivityIndicator color={theme.pine} accessibilityLabel="Searching" /> : null}
          </View>
          <SectionList<Result, Section> key={category + ':' + (ready ? query : '')}
            sections={sections} keyExtractor={(item) => item.kind + item.uuid}
            keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" stickySectionHeadersEnabled={false}
            showsVerticalScrollIndicator={false} ListEmptyComponent={empty} contentContainerStyle={styles.list}
            renderSectionHeader={({ section }) => {
              if (!ready && section.title === 'Areas') return null;
              return (
                <View style={styles.section}>
                  <AppText type="heading" style={styles.flex}>{!ready && section.title === 'Routes' ? 'Routes on Date Wall' : section.title}</AppText>
                  {section.total && section.total > section.data.length ?
                    <SectionLink search label={'All ' + section.total} onPress={() => setCategory(section.title)} /> :
                    ready ? <AppText type="small" color="textSecondary">{section.data.length}</AppText> : null}
                </View>
              );
            }}
            renderItem={({ item }) => <SearchRow item={item} active={wide && item.uuid === preview?.uuid}
              detail={ready ? undefined : featured.detail(item)} preview={wide ? () => setHover(item.uuid) : undefined} />}
            ListFooterComponent={ready ? search.data?.partial ? <AppText type="small">{partial}</AppText> : undefined : (
              <View style={styles.suggestions}>
                {error && results.length ? <Button variant="secondary" label="Retry featured results" onPress={featured.retry} /> : null}
                <AppText type="heading">Try a search</AppText>
                <View style={styles.chips}>
                  {['Date Wall', 'Logan Canyon', 'Hooked'].map((name) => (
                    <Button key={name} label={name} size="small" variant="secondary" onPress={() => { setCategory('All'); setText(name); }} />
                  ))}
                </View>
              </View>
            )} />
        </View>
        {wide && preview ? <SearchPreview item={preview} detail={ready ? undefined : featured.detail(preview)} /> : null}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  page: { flex: 1, width: '100%', alignSelf: 'center' },
  content: { flex: 1, flexDirection: 'row' },
  categories: { flexDirection: 'row', alignItems: 'center' },
  list: { paddingBottom: Spacing.five },
  section: { minHeight: TapTarget, flexDirection: 'row', alignItems: 'center', paddingTop: Spacing.one },
  suggestions: { paddingTop: Spacing.five, gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
