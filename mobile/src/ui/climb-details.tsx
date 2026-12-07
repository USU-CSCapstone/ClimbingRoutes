import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import type { Climb, GradeSystem } from '@/core/types';
import { lengthText } from '@/core/units';
import { usePreferences } from '@/data/preferences';
import { Section, StatGrid } from '@/ui/components';
import { AppText } from '@/ui/text';

const GRADE_LABELS: Record<GradeSystem, string> = {
  yds: 'YDS',
  vscale: 'V',
  french: 'French',
  font: 'Font',
  uiaa: 'UIAA',
  ewbank: 'Ewbank',
  wi: 'WI',
};

/** OpenBeta writes a first ascent nobody recorded as "unknown". */
export function knownFirstAscent(fa: string | null): string | null {
  return fa && fa.trim().toLowerCase() !== 'unknown' ? fa : null;
}

/**
 * A route's length, bolts, first ascent and other grades, as tiles. Only what
 * OpenBeta knows is shown, with lengths in the units picked in Settings. Shared by the route page and the 3D view's details.
 */
export function ClimbFacts({ climb }: { climb: Climb }) {
  const { units } = usePreferences();
  const otherGrades = Object.entries(climb.allGrades)
    .filter(([system]) => system !== climb.grade?.system)
    .map(([system, text]) => `${GRADE_LABELS[system as GradeSystem]} ${text}`)
    .join(' · ');
  const fa = knownFirstAscent(climb.fa);
  const items = [
    climb.lengthMeters ? { label: 'Length', value: lengthText(climb.lengthMeters, units) } : null,
    climb.bolts ? { label: 'Bolts', value: String(climb.bolts) } : null,
    fa ? { label: 'First ascent', value: fa } : null,
    otherGrades ? { label: 'Other grades', value: otherGrades } : null,
  ].filter((i): i is { label: string; value: string } => i != null);
  return <StatGrid items={items} />;
}

/** The route's description, then where it starts and what gear it takes, each only if OpenBeta has it. */
export function ClimbText({ climb }: { climb: Climb }) {
  return (
    <View style={styles.text}>
      <Section label="Description">
        {climb.description ? (
          <AppText style={styles.body}>{climb.description}</AppText>
        ) : (
          <AppText color="textSecondary" style={styles.body}>
            OpenBeta has no description of this route yet.
          </AppText>
        )}
      </Section>
      {climb.locationText ? (
        <Section label="Where it starts">
          <AppText style={styles.body}>{climb.locationText}</AppText>
        </Section>
      ) : null}
      {climb.protection ? (
        <Section label="Protection">
          <AppText style={styles.body}>{climb.protection}</AppText>
        </Section>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  text: { gap: Spacing.four },
  body: { fontSize: 16.5, lineHeight: 24 },
});
