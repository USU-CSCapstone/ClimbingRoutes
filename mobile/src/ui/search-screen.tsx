import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  SectionList,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { Spacing, TapTarget } from '@/constants/theme';
import { hasFilters } from '@/core/filters';
import { GRADE_CHECK_LIMIT, MIN_QUERY_LENGTH } from '@/core/search';
import type { SearchResult } from '@/core/types';
import { useFilters } from '@/data/filters';
import { useSearch } from '@/data/queries';
import { useTheme } from '@/hooks/use-theme';
import { Button, contentWidth, disciplineText, GradePill, LinkRow, Message, SectionHeader, SkeletonRows, TabTitle } from '@/ui/components';
import { FilterBar } from '@/ui/filters';
import { MotionPressable, usePointerHover } from '@/ui/motion';
import { useHrefs } from '@/ui/nav';
import { PlaceRow } from '@/ui/rows';
import { AppText } from '@/ui/text';

/** Names to try, for a first search. */
const SUGGESTIONS = ['Date Wall', 'Logan Canyon', 'Hooked'];

/**
 * The Search tab: every route and area in the USA by name. The box is at the
 * bottom, where a thumb reaches it, with the filters over it.
 */
export function SearchScreen() {
  const theme = useTheme();
  const hrefs = useHrefs();
  const navigation = useNavigation<{ setParams(params: { q?: string }): void }>();
  const { q } = useLocalSearchParams<{ q?: string }>();
  const { hovered, pointerProps } = usePointerHover();
  const [focused, setFocused] = useState(false);
  const [text, setText] = useState(q ?? '');
  // ?q= is what was typed on Home. It's taken into the box, then cleared, so typing
  // the same words on Home again still replaces whatever is here. This screen's own
  // setParams, not router.setParams, which goes to whichever navigator is on top.
  const [seenQ, setSeenQ] = useState(q);
  if (q !== seenQ) {
    setSeenQ(q);
    if (q) setText(q);
  }
  useEffect(() => {
    if (q !== undefined) navigation.setParams({ q: undefined });
  }, [q, navigation]);
  const query = useDebounced(text, 200);
  const { data, isFetching, error, refetch } = useSearch(query);
  const filtered = hasFilters(useFilters());

  const ready = query.trim().length >= MIN_QUERY_LENGTH;
  const areaSection = { title: 'Areas', data: (data?.areas ?? []) as SearchResult[] };
  const climbSection = { title: 'Routes', data: (data?.climbs ?? []) as SearchResult[] };
  const sections = !ready
    ? []
    : (data?.best === 'areas' ? [areaSection, climbSection] : [climbSection, areaSection]).filter(
        (s) => s.data.length > 0,
      );

  const partialNote = `Only the ${GRADE_CHECK_LIMIT.toLocaleString()} best name matches were checked against your grades. Type more of the name to find others.`;

  let body;
  if (!ready) {
    body = (
      <Message
        icon="search"
        title="Search by name"
        detail="Routes and areas in the USA."
        action={
          <View style={styles.suggestions}>
            {SUGGESTIONS.map((name) => (
              <Button key={name} label={name} onPress={() => setText(name)} variant="secondary" size="small" />
            ))}
          </View>
        }
      />
    );
  } else if (error && !data) {
    body = (
      <Message icon="cloud-offline-outline" title="Search failed" detail={error.message} onRetry={() => refetch()} retrying={isFetching} />
    );
  } else if (!data) {
    body = (
      <View style={styles.list}>
        <SkeletonRows />
      </View>
    );
  } else if (sections.length === 0) {
    body = (
      <Message
        icon="search-outline"
        title="No matches"
        detail={
          data.partial
            ? partialNote
            : filtered
            ? `Nothing matches “${query.trim()}” with your filters.`
            : `Nothing in the USA matches “${query.trim()}”.`
        }
      />
    );
  } else {
    body = (
      <SectionList
        sections={sections}
        keyExtractor={(item) => `${item.kind}:${item.uuid}`}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={styles.list}
        stickySectionHeadersEnabled={false}
        ListFooterComponent={
          data.partial ? (
            <AppText type="small" color="textSecondary" style={styles.partial}>
              {partialNote}
            </AppText>
          ) : undefined
        }
        renderSectionHeader={({ section }) => (
          <SectionHeader title={section.title} detail={countOf(section.data.length)} style={styles.sectionHeader} />
        )}
        renderItem={({ item }) =>
          item.kind === 'climb' ? (
            <LinkRow
              href={hrefs.climb(item.uuid)}
              title={item.name}
              subtitle={[disciplineText(item.disciplines), shortPath(item.path)].filter(Boolean).join(' · ')}
              trailing={<GradePill grade={item.grade} />}
            />
          ) : (
            <PlaceRow
              uuid={item.uuid}
              name={item.name}
              totalClimbs={item.totalClimbs}
              isLeaf={item.isLeaf}
              detail={shortPath(item.path)}
              href={hrefs.area(item.uuid, item.isLeaf)}
            />
          )
        }
      />
    );
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <TabTitle>Search</TabTitle>
      <View style={styles.flex}>{body}</View>
      {/* The search box sits at the bottom so it's reachable one-handed, in the same column as the results. */}
      <View style={{ backgroundColor: theme.background }}>
        <View style={styles.inputBar}>
          <FilterBar />
          <View
            {...pointerProps}
            style={[
              styles.inputWrap,
              { backgroundColor: theme.backgroundElement },
              hovered && { borderColor: theme.textSecondary },
              focused && { borderColor: theme.accent },
            ]}>
            <Ionicons name="search" size={21} color={hovered || focused ? theme.accent : theme.textSecondary} />
            <TextInput
              value={text}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onChangeText={setText}
              placeholder="Search routes and areas"
              placeholderTextColor={theme.textSecondary}
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="search"
              accessibilityLabel="Search routes and areas"
              clearButtonMode="never"
              style={[styles.input, { color: theme.text }]}
            />
            {isFetching ? <ActivityIndicator accessibilityLabel="Searching" color={theme.textSecondary} /> : null}
            {text ? (
              <MotionPressable
                kind="icon"
                role="button"
                onPress={() => setText('')}
                style={styles.end}
                accessibilityLabel="Clear search">
                <Ionicons name="close-circle" size={22} color={theme.textSecondary} />
              </MotionPressable>
            ) : null}
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function countOf(n: number): string {
  return n === 1 ? '1 match' : `${n} matches`;
}

/** Last few areas of the path, which are the ones that tell results apart. */
function shortPath(path: string[]): string {
  return path.slice(-3).join(' › ');
}

function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { ...contentWidth, paddingBottom: Spacing.three },
  partial: { paddingHorizontal: Spacing.three, paddingTop: Spacing.three },
  sectionHeader: { paddingHorizontal: Spacing.three, paddingTop: Spacing.four, paddingBottom: Spacing.one },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: Spacing.two },
  inputBar: { ...contentWidth, paddingTop: Spacing.two, paddingBottom: Spacing.three - Spacing.one, gap: Spacing.two + Spacing.half },
  inputWrap: {
    marginHorizontal: Spacing.three,
    height: TapTarget,
    borderRadius: TapTarget / 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + Spacing.half,
    paddingLeft: Spacing.three + Spacing.half,
    paddingRight: Spacing.two,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  end: { minWidth: TapTarget, minHeight: TapTarget, alignItems: 'center', justifyContent: 'center', marginRight: -Spacing.two },
  input: { flex: 1, fontSize: 17, height: TapTarget, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null) },
});
