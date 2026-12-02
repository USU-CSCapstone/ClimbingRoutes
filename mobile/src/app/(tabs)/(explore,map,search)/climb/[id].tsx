import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useHasModel } from '@/data/models';
import { useClimb } from '@/data/queries';
import { ClimbFacts, ClimbText } from '@/ui/climb-details';
import { Breadcrumb, GradeBadge, Loading, Message, WallLink } from '@/ui/components';
import { AppText } from '@/ui/text';

export default function ClimbScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: climb, isPending, error } = useClimb(id);
  const hasModel = useHasModel(climb?.path.at(-1)?.uuid);

  if (isPending) return <Loading />;
  if (error) return <Message title="Couldn't load this route" detail={error.message} />;
  if (!climb) return <Message title="Route not found" />;

  const onWall = climb.path.at(-1);

  return (
    <>
      <Stack.Screen options={{ title: climb.name }} />
      <ScrollView contentContainerStyle={styles.content}>
        <Breadcrumb path={climb.path} endsAtWall />
        <View style={styles.titleRow}>
          <AppText type="title" style={styles.title}>
            {climb.name}
          </AppText>
          <GradeBadge grade={climb.grade} large />
        </View>
        <ClimbFacts climb={climb} />
        {onWall && hasModel ? <WallLink wallUuid={onWall.uuid} route={climb.uuid} label="See it on the 3D wall" /> : null}
        <ClimbText climb={climb} />
        <AppText type="small" color="textSecondary" style={styles.credit}>
          Data from OpenBeta (CC0)
        </AppText>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.three,
    gap: Spacing.four,
    paddingBottom: Spacing.five,
  },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three },
  title: { flex: 1 },
  credit: { marginTop: Spacing.three },
});
