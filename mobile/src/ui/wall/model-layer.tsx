import Ionicons from '@expo/vector-icons/Ionicons';
import { lazy, Suspense } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Colors, Spacing, TapTarget } from '@/constants/theme';
import type { Uuid } from '@/core/types';
import { DOM_WEBVIEW } from '@/ui/dom';
import { AppText } from '@/ui/text';
import type {
  CleanUpInfo,
  CleanUpState,
  CleanUpSummary,
  CropDrag,
  Insets,
  ModelCacheKey,
  ModelInfo,
  SurfaceHit,
  ViewerRoute,
} from '@/viewer/types';

// Loaded on demand so three.js stays out of the app's main web bundle.
const WallViewer = lazy(() => import('@/viewer/wall-viewer'));

export const VIEWER_BACKGROUND = '#1b1d21';
const ON_DARK = Colors.dark;

export interface ModelStatus {
  /** Bumped to reload the model after an error. */
  attempt: number;
  percent: number | null;
  info: ModelInfo | null;
  error: string | null;
}

/**
 * The 3D model behind everything else on the wall page, with its loading and
 * error states. It starts loading as soon as it's shown. If it can't load, it
 * says why and waits for Try again: nothing here retries by itself.
 */
export function ModelLayer({
  url,
  cache,
  lines,
  highlighted,
  insets,
  showWholeWall,
  reframe,
  status,
  onProgress,
  onLoad,
  onError,
  onRetry,
  onRouteTap,
  onEmptyTap,
  onSurfaceTap,
  dimOthers,
  showPoints,
  flyToHighlight,
  onFps,
  cleanUp,
  onCleanUpReady,
  onPieceTap,
  onCleanUpChange,
  onCropDrag,
}: {
  /** The model file's URL. */
  url: string;
  /** Keep the file on the device under this key, for versions that never change. */
  cache?: ModelCacheKey;
  lines: ViewerRoute[];
  highlighted: Uuid | null;
  insets: Insets;
  showWholeWall: number;
  /** Change this number to frame the picked route again, or the whole wall with none, after the layout around the model changes. */
  reframe?: number;
  status: ModelStatus;
  onProgress: (percent: number) => void;
  onLoad: (info: ModelInfo) => void;
  onError: (message: string) => void;
  onRetry: () => void;
  onRouteTap: (uuid: Uuid) => void;
  onEmptyTap: () => void;
  /** For drawing: every tap, with the point on the rock under it. */
  onSurfaceTap?: (hit: SurfaceHit | null) => void;
  dimOthers?: boolean;
  showPoints?: boolean;
  flyToHighlight?: boolean;
  onFps?: (fps: number) => void;
  /** The moderator's clean-up mode: what is marked for removal. Left out everywhere else. */
  cleanUp?: CleanUpState | null;
  onCleanUpReady?: (info: CleanUpInfo) => void;
  onPieceTap?: (piece: number) => void;
  onCleanUpChange?: (summary: CleanUpSummary) => void;
  onCropDrag?: (drag: CropDrag) => void;
}) {
  // Messages sit in the middle of the area the page's controls leave uncovered.
  const area = {
    paddingTop: insets.top,
    paddingRight: insets.right + Spacing.four,
    paddingBottom: insets.bottom,
    paddingLeft: insets.left + Spacing.four,
  };
  return (
    <View style={[StyleSheet.absoluteFill, styles.model]}>
      <Suspense fallback={null}>
        <WallViewer
          key={status.attempt}
          model={url}
          cache={cache}
          // After Try again, a version remembered as one that won't open gets one more go.
          retry={status.attempt > 0}
          routes={lines}
          highlighted={highlighted}
          insets={insets}
          showWholeWall={showWholeWall}
          reframe={reframe}
          onProgress={(fraction) => onProgress(Math.floor(fraction * 100))}
          onLoad={onLoad}
          onError={onError}
          onRouteTap={onRouteTap}
          onEmptyTap={onEmptyTap}
          onSurfaceTap={onSurfaceTap}
          dimOthers={dimOthers}
          showPoints={showPoints}
          flyToHighlight={flyToHighlight}
          onFps={onFps}
          cleanUp={cleanUp}
          onCleanUpReady={onCleanUpReady}
          onPieceTap={onPieceTap}
          onCleanUpChange={onCleanUpChange}
          onCropDrag={onCropDrag}
          dom={{ ...DOM_WEBVIEW, style: styles.fill, scrollEnabled: false }}
        />
      </Suspense>
      {status.error ? (
        <View style={[styles.overlay, area]}>
          <Ionicons name="alert-circle-outline" size={44} color={ON_DARK.danger} />
          <AppText type="heading" style={styles.title}>
            Couldn&apos;t load the 3D model
          </AppText>
          <AppText type="small" style={styles.detail} numberOfLines={3}>
            {status.error}
          </AppText>
          <Pressable role="button" onPress={onRetry} style={({ pressed }) => [styles.retry, pressed && styles.pressed]}>
            <Ionicons name="refresh" size={20} color={VIEWER_BACKGROUND} />
            <AppText style={styles.retryText}>Try again</AppText>
          </Pressable>
        </View>
      ) : status.info ? null : (
        <View style={[styles.overlay, styles.passThrough, area]}>
          <AppText style={styles.title}>Loading the 3D wall</AppText>
          {status.percent == null ? (
            <ActivityIndicator color={ON_DARK.text} />
          ) : (
            <>
              <View style={styles.track}>
                <View style={[styles.trackFill, { width: `${status.percent}%` }]} />
              </View>
              <AppText type="small" style={styles.detail}>
                {status.percent < 100 ? `${status.percent}%` : 'Almost ready…'}
              </AppText>
            </>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  model: { backgroundColor: VIEWER_BACKGROUND },
  fill: { flex: 1 },
  passThrough: { pointerEvents: 'none' },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    backgroundColor: VIEWER_BACKGROUND,
  },
  title: { color: ON_DARK.text, fontWeight: '700', textAlign: 'center' },
  detail: { color: ON_DARK.textSecondary, textAlign: 'center', maxWidth: 420 },
  track: {
    width: 220,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    overflow: 'hidden',
  },
  trackFill: { height: '100%', borderRadius: 3, backgroundColor: ON_DARK.text },
  retry: {
    minHeight: TapTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginTop: Spacing.two,
    paddingHorizontal: Spacing.four,
    borderRadius: 24,
    backgroundColor: ON_DARK.text,
  },
  retryText: { color: VIEWER_BACKGROUND, fontWeight: '700' },
  pressed: { opacity: 0.7 },
});
