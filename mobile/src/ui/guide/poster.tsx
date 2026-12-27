import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Guide, Spacing } from '@/constants/theme';
import { gradeValue } from '@/core/grades';
import { useHasModel } from '@/data/models';
import { useArea } from '@/data/queries';
import { climbCount } from '@/ui/components';
import { WallArt } from '@/ui/guide/media';
import { FEATURED_WALL } from '@/ui/home/featured-wall';
import { CLIP, Display, Fade, GoCircle } from '@/ui/kit';
import { MotionPressable } from '@/ui/motion';
import { useHrefs } from '@/ui/nav';
import { AppText } from '@/ui/text';

export function WallPoster({ uuid, name, total, compact = false }: {
  uuid: string; name: string; total?: number; compact?: boolean;
}) {
  const hrefs = useHrefs();
  const area = useArea(uuid).data;
  const model = useHasModel(uuid);
  const grades = (area?.climbs ?? []).map((c) => c.grade).filter((g) => g && gradeValue(g) != null);
  const sorted = grades.sort((a, b) => gradeValue(a)! - gradeValue(b)!);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const range = first && last && first.system === last.system && first.text !== last.text ? ` · ${first.text} to ${last.text}` : '';
  const count = area?.totalClimbs ?? total;
  const detail = count == null ? 'View routes' : climbCount(count) + range;
  const topo = uuid === FEATURED_WALL.uuid;
  return (
    <MotionPressable kind="card" role="link" accessibilityLabel={`Open ${name}, ${detail}`}
      onPress={() => router.push(hrefs.wall(uuid))} style={[styles.poster, compact && styles.compact]}>
      <View pointerEvents="none" style={styles.art}>
        <WallArt uuid={uuid} />
        <Fade horizontal color={Guide.ink} stops={[[0, 1], [0.42, 0.65], [0.9, 0]]} />
      </View>
      <View style={styles.copy}>
        <View style={styles.kicker}>
          <Ionicons name={model || topo ? 'cube-outline' : 'location-outline'} color={Guide.lime} size={16} />
          <AppText style={styles.label}>{topo ? 'Wall topo' : model ? '3D wall' : 'Wall'}</AppText>
        </View>
        <Display numberOfLines={2} style={[styles.title, compact && styles.small]}>{name}</Display>
        <AppText style={styles.detail}>{detail}</AppText>
      </View>
      {compact ? null : <GoCircle size={44} background={Guide.lime} color={Guide.ink} />}
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  poster: {
    minHeight: 162, flexGrow: 1, borderRadius: 20, overflow: CLIP, backgroundColor: Guide.ink,
    flexDirection: 'row', alignItems: 'center', padding: Spacing.three + Spacing.half, gap: Spacing.two,
  },
  compact: { minHeight: 122, borderRadius: 0, paddingHorizontal: Spacing.one, paddingVertical: Spacing.two },
  art: { ...StyleSheet.absoluteFill, left: '20%' },
  copy: { flex: 1, gap: Spacing.one },
  kicker: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  label: { color: Guide.lime, textTransform: 'uppercase', fontSize: 12, lineHeight: 18, letterSpacing: 0.7, fontWeight: '800' },
  title: { color: Guide.white, fontSize: 34, lineHeight: 42, letterSpacing: -1.6 },
  small: { fontSize: 25, lineHeight: 30, letterSpacing: -1 },
  detail: { color: Guide.white, fontSize: 15, lineHeight: 21, fontWeight: '700' },
});
