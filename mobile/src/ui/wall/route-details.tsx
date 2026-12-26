import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { useClimb } from '@/data/queries';
import { ClimbFacts, ClimbText } from '@/ui/climb-details';
import { Button, CloseButton, Credit, disciplineText, Skeleton } from '@/ui/components';
import { Display } from '@/ui/kit';
import { AppText } from '@/ui/text';
import { GradePill, NumberBadge } from '@/ui/wall/parts';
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
      onClose={onClose}
      share={0.62}
      top={(dismiss) => (
        <View style={styles.heading}>
          <NumberBadge route={route} linesKnown={linesKnown} size={34} />
          <View style={styles.fill}>
            <Display numberOfLines={2} style={styles.title}>
              {route.name}
            </Display>
            {route.disciplines.length ? (
              <AppText color="textSecondary" style={styles.kind}>
                {disciplineText(route.disciplines)}
              </AppText>
            ) : null}
          </View>
          <GradePill grade={route.grade} large />
          <CloseButton label="Close route details" onPress={dismiss} />
        </View>
      )}>
      {() => (
        <ScrollView contentContainerStyle={[styles.body, { paddingBottom: safe.bottom + Spacing.four }]}>
          {climb.isPending ? (
            <View accessibilityLabel="Loading" style={styles.loading}>
              <Skeleton width="92%" height={16} />
              <Skeleton width="86%" height={16} />
              <Skeleton width="54%" height={16} />
            </View>
          ) : climb.error && !climb.data ? (
            <>
              <AppText role="alert" color="danger">{`Couldn't load the details: ${climb.error.message}`}</AppText>
              <Button
                label={climb.isFetching ? 'Trying…' : 'Try again'}
                busy={climb.isFetching}
                icon="refresh"
                size="small"
                onPress={() => climb.refetch()}
              />
            </>
          ) : !climb.data ? (
            <AppText color="textSecondary">OpenBeta no longer lists this route.</AppText>
          ) : (
            <>
              <ClimbText climb={climb.data} />
              <ClimbFacts climb={climb.data} />
              <Credit />
            </>
          )}
        </ScrollView>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  title: { fontSize: 22, lineHeight: 27, letterSpacing: -0.5 },
  kind: { fontSize: 15, lineHeight: 20 },
  loading: { gap: Spacing.two + Spacing.half, paddingTop: Spacing.one },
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
