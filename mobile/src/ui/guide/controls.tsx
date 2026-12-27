import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Guide, MaxContentWidth, Spacing, TapTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Button } from '@/ui/components';
import { Headline } from '@/ui/kit';
import { HoverShift, MotionPressable } from '@/ui/motion';
import { AppText } from '@/ui/text';

type Icon = ComponentProps<typeof Ionicons>['name'];

export function GuideTitle({ title }: { title: string }) {
  const safe = useSafeAreaInsets();
  return (
    <View style={[styles.title, { paddingTop: safe.top + Spacing.three }]}>
      <Headline>{title}</Headline>
      <Button icon="map-outline" label="Map" onPress={() => router.navigate('/(tabs)/(map)/map')} />
    </View>
  );
}

export function PhotoButton({ label, icon, onPress }: { label: string; icon: Icon; onPress: () => void }) {
  return (
    <MotionPressable role="button" kind="icon" accessibilityLabel={label} onPress={onPress}
      style={({ hovered }) => [styles.circle, hovered && { backgroundColor: Guide.ink }]}>
      <Ionicons name={icon} size={22} color={Guide.white} />
    </MotionPressable>
  );
}

export function Chip({ label, picked, onPress, raised }: { label: string; picked: boolean; onPress: () => void; raised?: boolean }) {
  const theme = useTheme();
  return (
    <MotionPressable role="button" kind="choice" accessibilityLabel={label} aria-pressed={picked} onPress={onPress} style={styles.hit}>
      {({ hovered }) => (
        <View style={[
          styles.chip, raised && { boxShadow: Guide.shadow },
          { borderColor: picked ? Guide.ink : theme.border, backgroundColor: picked ? Guide.ink : hovered ? theme.backgroundElement : theme.raised },
        ]}>
          <AppText style={[styles.chipText, picked && { color: Guide.lime }]}>{label}</AppText>
        </View>
      )}
    </MotionPressable>
  );
}

export function SectionLink({ label, onPress }: { label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <MotionPressable role="link" kind="link" onPress={onPress} accessibilityLabel={label} style={styles.link}>
      <AppText type="small" color="accent" style={styles.bold}>{label}</AppText>
      <HoverShift x={3}><Ionicons name="arrow-forward" size={18} color={theme.accent} /></HoverShift>
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  title: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.three + Spacing.one, paddingBottom: Spacing.three },
  circle: { width: TapTarget, height: TapTarget, alignItems: 'center', justifyContent: 'center', borderRadius: TapTarget, borderWidth: 1, borderColor: Guide.white, backgroundColor: Guide.glass },
  hit: { minHeight: TapTarget, justifyContent: 'center', flexGrow: 1 },
  chip: { alignItems: 'center', justifyContent: 'center', paddingVertical: Spacing.two + Spacing.half, paddingHorizontal: Spacing.two, borderRadius: 30, borderWidth: 1 },
  chipText: { fontSize: 14, lineHeight: 20, letterSpacing: -0.3, fontWeight: '700' },
  link: { minHeight: TapTarget, flexDirection: 'row', gap: Spacing.two, alignItems: 'center' },
  bold: { fontWeight: '700' },
});
