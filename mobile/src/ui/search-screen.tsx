import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, Platform, SectionList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing, TapTarget } from '@/constants/theme';
import { hasFilters } from '@/core/filters';
import { gradeFromText } from '@/core/grades';
import { GRADE_CHECK_LIMIT, MIN_QUERY_LENGTH } from '@/core/search';
import { useFilters } from '@/data/filters';
import { useLibrary } from '@/data/guide-prefs';
import { useSavedRoutes } from '@/data/logbook';
import { useSearch } from '@/data/queries';
import { useDebounced } from '@/hooks/use-debounced';
import { useGuideLayout } from '@/hooks/use-guide-layout';
import { useTheme } from '@/hooks/use-theme';
import { Message, SkeletonRows } from '@/ui/components';
import { FilterBar, FilterButton } from '@/ui/filters';
import { Chip, GuideTitle, SectionLink, UnderlineTabs } from '@/ui/guide/controls';
import { usePopular } from '@/ui/guide/places';
import { SearchField, useGuideSearch } from '@/ui/guide/search-field';
import { type Result, SearchPreview, SearchRow } from '@/ui/guide/search-results';
import { AppText } from '@/ui/text';

const categories = ['All', 'Areas', 'Walls', 'Routes'] as const;
type Category = (typeof categories)[number];
type Section = { title: Category; data: Result[] };

function useSavedSections(query: string): Section[] {
  const { places } = useLibrary();
  const saved = useSavedRoutes();
  const matches = (text: string) => text.toLowerCase().includes(query.trim().toLowerCase());
  const visible = places.filter((p) => matches([p.name, ...p.path].join(' ')));
  return [
    { title: 'Areas', data: visible.filter((p) => !p.isLeaf) },
    { title: 'Walls', data: visible.filter((p) => p.isLeaf) },
    { title: 'Routes', data: (saved.data ?? []).filter((r) => matches([r.name, r.grade, r.wall_name].join(' ')))
      .map((r) => ({ kind: 'climb', name: r.name, uuid: r.climb_uuid, grade: gradeFromText(r.grade),
        path: [r.wall_name], disciplines: [], wallUuid: r.wall_uuid })) },
  ];
}

export function SearchScreen() {
  const theme = useTheme();
  const safe = useSafeAreaInsets();
  const { wide, gutter, width, height, gap, navInset } = useGuideLayout();
  const [available, setAvailable] = useState(height);
  const compact = !wide && available < 510;
  const { q } = useLocalSearchParams<{ q?: string }>();
  const navigation = useNavigation<{ setParams(params: { q?: string }): void }>();
  const { text, setText } = useGuideSearch();
  const input = text.trim();
  const ready = input.length >= MIN_QUERY_LENGTH;
  const [savedCategory, setSavedCategory] = useState<Category>('All');
  const [category, setCategory] = useState<Category>('All');
  const [onlySaved, setOnlySaved] = useState(false);
  const [query, setQuery] = useState(input);
  const [hover, setHover] = useState<string | null>(null);
  // Browsing a saved category must not narrow the next guide search.
  if ((!input || q !== undefined) && (onlySaved || category !== 'All')) {
    setCategory('All');
    setOnlySaved(false);
  }
  const browsing = ready && !onlySaved;
  const selected = browsing ? category : savedCategory;
  useEffect(() => {
    if (q !== undefined) {
      setText(q);
      navigation.setParams({ q: undefined });
    }
  }, [q, navigation, setText]);
  useEffect(() => {
    if (query === input) return;
    const timer = setTimeout(() => setQuery(input), 200);
    return () => clearTimeout(timer);
  }, [input, query]);
  const waiting = browsing && query !== input;
  const search = useSearch(browsing && !waiting ? query : '');
  function submit(value: string) {
    setText(value);
    setQuery(value.trim());
    Keyboard.dismiss();
    if (browsing && query === value.trim() && (search.error || search.data?.areasOnly)) search.refetch();
  }
  const saved = useSavedRoutes();
  const personal = useSavedSections(input);
  const popular = usePopular();
  const filtered = hasFilters(useFilters());
  const areas = search.data?.areas ?? [];
  const places: Section[] = [
    { title: 'Areas', data: areas.filter((a) => !a.isLeaf) },
    { title: 'Walls', data: areas.filter((a) => a.isLeaf) },
  ];
  if (areas[0]?.isLeaf) places.reverse();
  const routes: Section = { title: 'Routes', data: search.data?.climbs ?? [] };
  const matches = search.data?.best === 'areas' ? [...places, routes] : [routes, ...places];
  const sections = (browsing ? matches : personal)
    .filter((s) => s.data.length && (selected === 'All' || selected === s.title));
  const results = sections.flatMap((s) => s.data);
  // Avoid fetching the wall for every row the pointer crosses.
  const hovered = useDebounced(hover, 120);
  const resultPreview = results.find((r) => r.uuid === hovered);
  const preview = resultPreview ?? (!ready ? popular.find((p) => p.uuid === hovered) : undefined) ??
    results[0] ?? (!ready ? popular[0] : undefined);
  const partial = "We checked " + GRADE_CHECK_LIMIT.toLocaleString() + " routes. Some matches may be missing. Narrow your search with a name or filter.";
  const error = browsing ? search.error : saved.error;
  const loading = browsing ? waiting || (!search.data && search.isFetching) : saved.isPending && !saved.data;
  const limited = browsing && search.data?.areasOnly && (category === 'All' || category === 'Routes');
  const retryRoutes = (
    <View style={styles.empty}>
      <AppText type="small" color="textSecondary">Route search is unavailable. You can still look up areas and walls.</AppText>
      <SectionLink search label="Retry route search" onPress={() => search.refetch()} />
    </View>
  );
  const retry = () => browsing ? search.refetch() : saved.refetch();
  const empty = loading ? <SkeletonRows /> : error ? compact ? (
    <View style={styles.empty}>
      <AppText type="small" role="alert">{error.message}</AppText>
      <SectionLink search label="Try again" onPress={retry} />
    </View>
  ) : (
    <Message title="Search failed" detail={error.message} onRetry={retry} />
  ) : limited ? retryRoutes : !browsing ? (
    <View style={styles.empty}>
      <AppText type="heading">{ready ? 'No saved matches' : 'No saved ' + (selected === 'All' ? 'places or routes' : selected.toLowerCase()) + ' yet'}</AppText>
      <AppText type="small" color="textSecondary">{ready ? 'Try another name or turn off Saved only.' : 'Tap a bookmark to keep a place or route here.'}</AppText>
    </View>
  ) : (
    <Message icon="search-outline" title="No matches" detail={category !== 'All' ? 'Try All to see other matches.'
      : search.data?.partial ? partial : filtered ? 'Try changing your filters.' : 'Try another name or grade.'} />
  );
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.page, { paddingHorizontal: wide ? Math.max(gutter, (width - 1120) / 2) : gutter, paddingTop: wide ? 28 : safe.top + 9 }]}>
      <View style={styles.flex} onLayout={(event) => setAvailable(event.nativeEvent.layout.height)}>
        {compact ? null : <GuideTitle title="Search" wide={wide} />}
        {!wide ? (
          <View style={styles.categories}>
            <View style={styles.flex}><SearchField value={text} onChange={setText} onSubmit={submit} /></View>
            {compact ? <FilterButton /> : null}
          </View>
        ) : null}
        {filtered && browsing && !compact ? <FilterBar chipsOnly /> : null}
        <View style={[styles.content, { gap: wide ? gap * 0.8 : 0, paddingTop: wide ? Spacing.three : 0 }]}>
          <View style={styles.flex}>
            <View style={styles.categories}>
              <View style={styles.flex}>
                <UnderlineTabs search items={categories.map((key) => ({ key, label: key }))} value={selected}
                  onPick={browsing ? setCategory : setSavedCategory} />
              </View>
              {waiting || search.isFetching ? <ActivityIndicator color={theme.pine} accessibilityLabel="Searching" /> : null}
            </View>
            <SectionList<Result, Section> key={selected + ':' + (browsing ? 'all' : 'saved')} style={styles.flex}
              sections={sections} keyExtractor={(item) => item.kind + item.uuid}
              keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" stickySectionHeadersEnabled={false}
              ListHeaderComponent={ready ? <View style={styles.savedOnly}>
                <Chip label="Saved only" picked={onlySaved} onPress={() => setOnlySaved(!onlySaved)} />
              </View> : input ? <AppText type="small" color="textSecondary">Type at least {MIN_QUERY_LENGTH} characters to search the guide.</AppText> : undefined}
              showsVerticalScrollIndicator={false} ListEmptyComponent={empty} contentContainerStyle={{ paddingBottom: Spacing.five + navInset }}
              renderSectionHeader={({ section }) => {
                return (
                  <View style={styles.section}>
                    <AppText type="heading" style={styles.flex}>{browsing ? section.title : 'Saved ' + section.title.toLowerCase()}</AppText>
                    <AppText type="small" color="textSecondary">{section.data.length}</AppText>
                  </View>
                );
              }}
              renderItem={({ item }) => <SearchRow item={item} active={wide && item === preview}
                preview={wide ? () => setHover(item.uuid) : undefined} />}
              ListFooterComponent={ready ? limited && results.length ? retryRoutes :
                browsing && search.data?.partial ? <AppText type="small">{partial}</AppText> : undefined : (
                <View style={styles.suggestions}>
                  <AppText type="heading">Popular locations</AppText>
                  {popular.map((place) => <SearchRow key={place.uuid} item={place} detail={place.path[1]}
                    active={wide && place === preview} preview={wide ? () => setHover(place.uuid) : undefined} />)}
                </View>
              )} />
          </View>
          {wide && preview ? <SearchPreview item={preview} /> : null}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  page: { flex: 1, width: '100%', alignSelf: 'center' },
  content: { flex: 1, flexDirection: 'row' },
  categories: { flexDirection: 'row', alignItems: 'center' },
  section: { minHeight: TapTarget, flexDirection: 'row', alignItems: 'center', paddingTop: Spacing.one },
  suggestions: { paddingTop: Spacing.five, gap: Spacing.two },
  savedOnly: { alignSelf: 'flex-start' },
  empty: { paddingVertical: Spacing.four, gap: Spacing.one },
});
