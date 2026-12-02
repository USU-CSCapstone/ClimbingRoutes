import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { useClimb } from '@/data/queries';
import { ClimbFacts, ClimbText } from '@/ui/climb-details';
import { Section } from '@/ui/components';
import { AppText } from '@/ui/text';
import { GradePill, NumberBadge, RoundButton } from '@/ui/wall/parts';
import { Sheet } from '@/ui/wall/sheet';
import type { ShownRoute } from '@/ui/wall/types';

/** Everything OpenBeta has on a route, description first, in a sheet over the wall page. */
export function RouteDetailsSheet({
  route,
  linesKnown,
  onClose,
}: {
  route: ShownRoute;
  linesKnown: boolean;
  /** Called once the sheet has slid away. */
  onClose: () => void;
}) {
  const safe = useSafeAreaInsets();
  const climb = useClimb(route.uuid);
  return (
    <Sheet
      closeLabel="Close route details"
      onClose={onClose}
      top={(dismiss) => (
        <View style={styles.heading}>
          <NumberBadge route={route} linesKnown={linesKnown} size={34} />
          <AppText type="heading" numberOfLines={2} style={styles.fill}>
            {route.name}
          </AppText>
          <GradePill grade={route.grade} large />
          <RoundButton icon="close" label="Close route details" onPress={dismiss} size={34} />
        </View>
      )}>
      {() => (
        <ScrollView contentContainerStyle={[styles.body, { paddingBottom: safe.bottom + Spacing.four }]}>
          {climb.isPending ? (
            <AppText color="textSecondary">Loading details…</AppText>
          ) : climb.error ? (
            <AppText color="danger">{`Couldn't load the details: ${climb.error.message}`}</AppText>
          ) : !climb.data ? (
            <AppText color="textSecondary">OpenBeta no longer lists this route.</AppText>
          ) : (
            <>
              <Section label="Description">
                <AppText color={climb.data.description ? 'text' : 'textSecondary'}>
                  {climb.data.description ?? 'No description yet.'}
                </AppText>
              </Section>
              <ClimbFacts climb={climb.data} />
              <ClimbText climb={climb.data} description={false} />
              <AppText type="small" color="textSecondary">
                Data from OpenBeta (CC0)
              </AppText>
            </>
          )}
        </ScrollView>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + Spacing.half,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.three,
  },
  body: { paddingHorizontal: Spacing.three, gap: Spacing.four },
});
