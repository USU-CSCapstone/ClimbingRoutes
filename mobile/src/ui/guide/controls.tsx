import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { Guide, Spacing, TapTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { openFilters } from '@/ui/filters';
import { tap } from '@/ui/haptics';
import { Headline, NO_CLICK_FOCUS } from '@/ui/kit';
import { HoverShift, MotionPressable } from '@/ui/motion';
import { AppText } from '@/ui/text';

type Icon = ComponentProps<typeof Ionicons>['name'];

export function GuideTitle({ title, wide }: { title: string; wide: boolean }) {
  const theme = useTheme();
  const search = title === 'Search';
  const color = search ? theme.pine : theme.text;
  return (
    <View style={styles.title}>
      {search ? <AppText role="heading" type="title" style={{ fontSize: wide ? 38 : 30, lineHeight: wide ? 48 : 39 }}>Search</AppText>
        : <Headline style={{ fontSize: wide ? 44 : 34, lineHeight: wide ? 54 : 42 }}>{title}</Headline>}
      <MotionPressable kind="button" role="button" accessibilityLabel="Filters" onPress={openFilters} style={styles.hit}>
        {({ hovered }) => (
          <View style={[styles.filter, { borderColor: theme.border }, hovered && { backgroundColor: theme.backgroundElement }]}>
            <Ionicons name="options-outline" size={17} color={color} />
            <AppText style={[styles.chipText, { color }]}>Filters</AppText>
          </View>
        )}
      </MotionPressable>
    </View>
  );
}

export function UnderlineTabs<T extends string>({ items, value, onPick, search }: {
  items: { key: T; label: string }[]; value: T; onPick: (value: T) => void; search?: boolean;
}) {
  const theme = useTheme();
  return (
    <View role="tablist" style={[styles.tabs, { borderColor: theme.border }]}>
      {items.map(({ key, label }) => (
        <MotionPressable key={key} kind="link" role="tab" aria-selected={key === value} {...NO_CLICK_FOCUS}
          onPress={() => { tap(); onPick(key); }} style={styles.hit}>
          {({ hovered }) => {
            const color = hovered || key === value ? (search ? theme.pine : theme.accent) : theme.textSecondary;
            return (
              <>
                <AppText style={{ color, fontWeight: '600', fontSize: 15 }}>{label}</AppText>
                {key === value ? <View style={[styles.underline, { backgroundColor: color }]} /> : null}
              </>
            );
          }}
        </MotionPressable>
      ))}
    </View>
  );
}

export function PhotoButton({ label, icon, onPress }: { label: string; icon: Icon; onPress: () => void }) {
  return (
    <MotionPressable role="button" kind="icon" accessibilityLabel={label} onPress={onPress}
      style={styles.photo}>
      <View style={styles.circle}><Ionicons name={icon} size={19} color={Guide.white} /></View>
    </MotionPressable>
  );
}

export function Chip({ label, picked, onPress, raised }: { label: string; picked: boolean; onPress: () => void; raised?: boolean }) {
  const theme = useTheme();
  return (
    <MotionPressable role="button" kind="choice" accessibilityLabel={label} aria-pressed={picked} onPress={onPress} style={[styles.hit, { flexGrow: 1 }]}>
      {({ hovered }) => (
        <View style={[
          styles.chip, raised && { boxShadow: Guide.shadow },
          { borderColor: picked ? theme.accent : theme.border, backgroundColor: picked ? theme.accent : hovered ? theme.backgroundElement : theme.raised },
        ]}>
          <AppText style={[styles.chipText, picked && { color: theme.accentText }]}>{label}</AppText>
        </View>
      )}
    </MotionPressable>
  );
}

export function SectionLink({ label, onPress, search }: { label: string; onPress: () => void; search?: boolean }) {
  const theme = useTheme();
  return (
    <MotionPressable role="link" kind="link" onPress={onPress} accessibilityLabel={label} style={styles.link}>
      <AppText type="small" color={search ? "pine" : "accent"} style={styles.bold}>{label}</AppText>
      <HoverShift x={3}><Ionicons name="arrow-forward" size={18} color={search ? theme.pine : theme.accent} /></HoverShift>
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  title: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.four, borderBottomWidth: 1 },
  underline: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 3 },
  filter: { flexDirection: 'row', gap: Spacing.two, borderWidth: 1, borderRadius: 25, minHeight: 36, paddingHorizontal: 14, alignItems: 'center' },
  photo: { width: TapTarget, height: TapTarget, alignItems: 'center', justifyContent: 'center' },
  circle: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: TapTarget, borderWidth: 1, borderColor: Guide.white + '66', backgroundColor: Guide.glass },
  hit: { minHeight: TapTarget, justifyContent: 'center' },
  chip: { alignItems: 'center', justifyContent: 'center', paddingVertical: 6, paddingHorizontal: Spacing.two, borderRadius: 30, borderWidth: 1 },
  chipText: { fontSize: 13, lineHeight: 20, letterSpacing: -0.3, fontWeight: '700' },
  link: { minHeight: TapTarget, flexDirection: 'row', gap: Spacing.two, alignItems: 'center' },
  bold: { fontSize: 13, fontWeight: '700' },
});
