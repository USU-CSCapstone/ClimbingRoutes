import Ionicons from '@expo/vector-icons/Ionicons';
import { lazy, Suspense, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Difficulty, Spacing } from '@/constants/theme';
import { useArea } from '@/data/queries';
import { useTheme } from '@/hooks/use-theme';
import { IconButton } from '@/ui/components';
import { DOM_WEBVIEW } from '@/ui/dom';
import { Display } from '@/ui/home/kit';
import { Busy } from '@/ui/profile/kit';
import { ActionButton } from '@/ui/scan/controls';
import { Group } from '@/ui/settings/kit';
import { AppText } from '@/ui/text';
import { VIEWER_BACKGROUND } from '@/ui/wall/model-layer';
import { OnModel } from '@/ui/wall/parts';
import type { SavedModel } from '@/viewer/model-cache';
import type { SavedModelsCommand } from '@/viewer/saved-models';

const SavedModels = lazy(() => import('@/viewer/saved-models'));

const megabytes = (bytes: number) => `${Math.max(1, Math.round(bytes / 1e6))} MB`;

/**
 * The 3D walls kept on this device and how much room they take, with a way to
 * remove one or all of them. A wall is kept the first time it's opened, so it
 * opens again without signal; removing it only frees the space.
 */
export function Downloads() {
  const theme = useTheme();
  const [models, setModels] = useState<SavedModel[] | null>(null);
  const [command, setCommand] = useState<SavedModelsCommand>({ id: 0 });
  const send = (next: Omit<SavedModelsCommand, 'id'>) => setCommand((last) => ({ ...next, id: last.id + 1 }));
  const total = models?.reduce((sum, model) => sum + model.bytes, 0) ?? 0;

  return (
    <View style={styles.page}>
      {/* Does the reading and removing where the walls are kept. It draws nothing. */}
      <View pointerEvents="none" style={styles.bridge}>
        <Suspense fallback={null}>
          <SavedModels command={command} onList={setModels} dom={{ ...DOM_WEBVIEW, style: styles.bridge, scrollEnabled: false }} />
        </Suspense>
      </View>
      {models == null ? (
        <Busy />
      ) : (
        <>
          <View>
            <Display role="status" accessibilityLiveRegion="polite" style={styles.total}>{models.length ? megabytes(total) : 'Nothing yet'}</Display>
            <AppText color="textSecondary">
              {models.length === 0
                ? 'No walls are kept on this device.'
                : `kept on this device, for ${models.length === 1 ? '1 wall' : `${models.length} walls`}`}
            </AppText>
            {models.length ? (
              <View style={[styles.bar, { backgroundColor: theme.backgroundElement }]}>
                {models.map((model, i) => (
                  <View key={model.key} style={{ flex: model.bytes, backgroundColor: Difficulty[(i + 1) % Difficulty.length].mark }} />
                ))}
              </View>
            ) : null}
          </View>
          <AppText type="small" color="textSecondary">
            A wall is kept after you open it in 3D, so it opens again without signal. Removing one only frees space: it downloads again the next
            time you open it.
          </AppText>
          {models.length ? (
            <>
              <Group label="On this device">
                {models.map((model, i) => (
                  <ModelRow key={model.key} model={model} first={i === 0} onRemove={() => send({ forget: model.key })} />
                ))}
              </Group>
              <ActionButton label="Remove all" onPress={() => send({ forgetAll: true })} />
            </>
          ) : null}
        </>
      )}
    </View>
  );
}

function ModelRow({ model, first, onRemove }: { model: SavedModel; first: boolean; onRemove: () => void }) {
  const theme = useTheme();
  const area = useArea(model.wall);
  const name = area.data?.name ?? 'Wall';
  // The file's path ends in its version, like …/v2.glb.
  const version = /v(\d+)\.glb$/.exec(model.key)?.[1];
  return (
    <View style={[styles.row, first ? null : { borderTopWidth: 1.5, borderTopColor: theme.background }]}>
      <View style={styles.cube}>
        <Ionicons name="cube-outline" size={22} color={OnModel.muted} />
      </View>
      <View style={styles.flex}>
        <AppText numberOfLines={1} style={styles.name}>
          {name}
        </AppText>
        <AppText style={styles.detail} color="textSecondary">
          {[megabytes(model.bytes), version ? `version ${version}` : null].filter(Boolean).join(' · ')}
        </AppText>
      </View>
      <IconButton icon="trash-outline" label={`Remove ${name} from this device`} onPress={onRemove} variant="onCard" />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  page: { gap: Spacing.three },
  bridge: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  total: { fontSize: 40, lineHeight: 44, letterSpacing: -1.4 },
  bar: { height: 10, borderRadius: 5, marginTop: Spacing.three - Spacing.one, overflow: 'hidden', flexDirection: 'row', gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three - Spacing.one, paddingHorizontal: Spacing.three - Spacing.half, paddingVertical: Spacing.two + 1 },
  cube: { width: 64, height: 48, borderRadius: 10, backgroundColor: VIEWER_BACKGROUND, alignItems: 'center', justifyContent: 'center' },
  name: { fontWeight: '600' },
  detail: { fontSize: 13, lineHeight: 17 },
});
