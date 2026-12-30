import { useState } from 'react';
import { View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { MIN_QUERY_LENGTH } from '@/core/search';
import { type SavedPlace, useLibrary } from '@/data/guide-prefs';
import { useAreaChoices } from '@/data/queries';
import { useDebounced } from '@/hooks/use-debounced';
import { Message, SkeletonRows } from '@/ui/components';
import { SectionLink } from '@/ui/guide/controls';
import { GuidePlace } from '@/ui/guide/place';
import { usePopular } from '@/ui/guide/places';
import { SearchField } from '@/ui/guide/search-field';
import { backOr, EXPLORE } from '@/ui/nav';
import { Page } from '@/ui/page';
import { AppText } from '@/ui/text';

export function FavoriteArea() {
  const library = useLibrary();
  const [text, setText] = useState('');
  const query = text.trim();
  const settled = useDebounced(query, 220);
  const results = useAreaChoices(settled);
  const locations = usePopular();
  const searching = query.length >= MIN_QUERY_LENGTH;
  const waiting = searching && (results.isFetching || query !== settled);
  const choices = searching ? results.data ?? [] : locations;

  function choose(place?: SavedPlace) {
    if (library.choose(place)) backOr(EXPLORE);
  }
  return (
    <Page serif title="Favorite climbing area" width={640} up={EXPLORE}>
      <AppText color="textSecondary">Pick an area to see its walls first on Explore. Your choice and photos stay on this device.</AppText>
      <SearchField area value={text} onChange={setText} />
      {library.favorite ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}>
          <AppText style={{ flex: 1 }} type="heading">{library.favorite.name}</AppText>
          <SectionLink label="Clear favorite" onPress={() => choose()} />
        </View>
      ) : null}
      {library.error ? <AppText color="danger" role="alert">Couldn’t save this choice. Check your device storage.</AppText> : null}
      <View>
        <AppText type="heading">{searching ? 'Climbing areas' : 'Popular locations'}</AppText>
        {waiting ? <SkeletonRows count={2} /> :
          searching && results.error ? <Message title="Area search failed" detail={results.error.message} onRetry={() => results.refetch()} /> :
            choices.length ? choices.map((place) => (
              <GuidePlace key={place.uuid} place={place} selected={place.uuid === library.favorite?.uuid}
                detail={place.path.slice(1, 3).join(' › ')} onPress={() => choose(place)} />
            )) : <AppText color="textSecondary">No climbing areas found. Try another name.</AppText>}
      </View>
    </Page>
  );
}
