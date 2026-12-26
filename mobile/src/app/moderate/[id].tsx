import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useWallModel } from '@/data/review';
import { useTheme } from '@/hooks/use-theme';
import { Loading, Message } from '@/ui/components';
import { backOr } from '@/ui/nav';
import { ReviewScreen } from '@/ui/review/review-screen';
import { TopBar } from '@/ui/top-bar';

/** /moderate/<model id>: one model's review page, for a laptop browser. */
export default function ReviewRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const model = useWallModel(id);

  if (model.data) return <ReviewScreen model={model.data} />;
  return (
    <View style={[styles.page, { backgroundColor: theme.background }]}>
      {/* Profile has the moderator's lists, so it's the way back when there's no page before. */}
      <TopBar onBack={() => backOr('/(tabs)/profile')} />
      {model.isPending ? (
        <Loading />
      ) : model.error ? (
        <Message
          icon="cloud-offline-outline"
          title="Couldn't load the model"
          detail={model.error.message}
          onRetry={() => model.refetch()}
          retrying={model.isFetching}
        />
      ) : (
        <Message icon="help-circle-outline" title="Model not found" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
});
