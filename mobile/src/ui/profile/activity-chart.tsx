// A small bar chart of something done over time, with a switch between by
// week, by month and all time. One series, in the app's progress blue.
import { Fragment, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { Difficulty, Spacing } from '@/constants/theme';
import { type ActivityRange, activityBars } from '@/core/activity';
import { useTheme } from '@/hooks/use-theme';
import { NO_CLICK_FOCUS } from '@/ui/kit';
import { MotionPressable } from '@/ui/motion';
import { tap } from '@/ui/haptics';
import { AppText } from '@/ui/text';

const RANGES: { value: ActivityRange; label: string }[] = [
  { value: 'week', label: 'By week' },
  { value: 'month', label: 'By month' },
  { value: 'all', label: 'All time' },
];
const BAR_COLOR = Difficulty[1].mark;
const HEIGHT = 84;
/** The bars stand on this line; the labels go under it. */
const BASE = 62;
/** Room left over the tallest bar for its number. */
const TOP = 18;
const MAX_BAR = 34;
const RADIUS = 4;
/** The switch is drawn this high, and its taps reach out to the 56 a tap needs. */
const SWITCH_HEIGHT = 32;
const SWITCH_SLOP = 12;

/** `timestamps` are when each thing happened. A bar of zero is a thin line, and only bars above zero get a number. */
export function ActivityChart({ label, timestamps }: { label: string; timestamps: string[] }) {
  const theme = useTheme();
  const [range, setRange] = useState<ActivityRange>('week');
  const [width, setWidth] = useState(0);
  const { bars, caption } = activityBars(timestamps, range);
  const max = Math.max(1, ...bars.map((b) => b.value));
  const slot = width / bars.length;
  const bar = Math.max(4, Math.min(MAX_BAR, slot - 14));

  return (
    <View style={styles.chart}>
      <View style={styles.head}>
        <View role="radiogroup" accessibilityLabel={`${label}, over what time`} style={[styles.switch, { backgroundColor: theme.backgroundElement }]}>
          {RANGES.map((option) => {
            const on = option.value === range;
            return (
              <MotionPressable
                key={option.value}
                role="radio"
                accessibilityState={{ checked: on }}
                hitSlop={SWITCH_SLOP}
                onPress={() => {
                  if (on) return;
                  tap();
                  setRange(option.value);
                }}
                {...NO_CLICK_FOCUS}
                // One not picked darkens and rises a pixel under the mouse.
                lift={on ? 0 : 1}
                style={({ hovered }) => [
                  styles.option,
                  on ? { backgroundColor: theme.background } : hovered && { backgroundColor: `${theme.background}8C` },
                ]}>
                {({ hovered }) => (
                  <AppText numberOfLines={1} style={[styles.optionText, { color: on || hovered ? theme.text : theme.textSecondary }]}>
                    {option.label}
                  </AppText>
                )}
              </MotionPressable>
            );
          })}
        </View>
        {/* Two lines, so "Total since Oct 2026" fits beside the switch on a phone. */}
        <AppText type="small" color="textSecondary" numberOfLines={2} style={styles.caption}>
          {caption}
        </AppText>
      </View>
      <View
        accessible
        accessibilityLabel={`${label}. ${caption}: ${bars.map((b) => `${b.label}, ${b.value}`).join('; ')}`}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={styles.plot}>
        {width ? (
          <Svg width={width} height={HEIGHT}>
            <Line x1={0} x2={width} y1={BASE + 0.5} y2={BASE + 0.5} stroke={theme.border} strokeWidth={1} />
            {bars.map((b, i) => {
              const x = i * slot + (slot - bar) / 2;
              const middle = x + bar / 2;
              const h = (b.value / max) * (BASE - TOP);
              const r = Math.min(RADIUS, h / 2, bar / 2);
              return (
                <Fragment key={i}>
                  {b.value ? (
                    <>
                      <Path
                        d={`M${x} ${BASE} V${BASE - h + r} Q${x} ${BASE - h} ${x + r} ${BASE - h} H${x + bar - r} Q${x + bar} ${BASE - h} ${x + bar} ${BASE - h + r} V${BASE} Z`}
                        fill={BAR_COLOR}
                      />
                      <SvgText x={middle} y={BASE - h - 4} textAnchor="middle" fontSize={12} fontWeight="700" fill={theme.text}>
                        {String(b.value)}
                      </SvgText>
                    </>
                  ) : (
                    <Rect x={x} y={BASE - 2} width={bar} height={2} rx={1} fill={theme.border} />
                  )}
                  <SvgText x={middle} y={HEIGHT - 4} textAnchor="middle" fontSize={11} fill={theme.textSecondary}>
                    {b.label}
                  </SvgText>
                </Fragment>
              );
            })}
          </Svg>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { paddingTop: Spacing.three, gap: Spacing.two },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  switch: { flexDirection: 'row', borderRadius: 10, padding: 3 },
  option: {
    height: SWITCH_HEIGHT - 6,
    paddingHorizontal: Spacing.two + Spacing.one,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  optionText: { fontSize: 13, lineHeight: 17, fontWeight: '700' },
  caption: { flexShrink: 1, textAlign: 'right' },
  plot: { height: HEIGHT },
});
