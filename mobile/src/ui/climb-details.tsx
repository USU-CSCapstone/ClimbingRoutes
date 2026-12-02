import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import type { Climb, GradeSystem } from '@/core/types';
import { disciplineText, Section } from '@/ui/components';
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

/** A route's type, length, bolts, first ascent and other grades, as labeled rows. Shared by the route page and the wall page's details sheet. */
export function ClimbFacts({ climb }: { climb: Climb }) {
  const otherGrades = Object.entries(climb.allGrades)
    .filter(([system]) => system !== climb.grade?.system)
    .map(([system, text]) => `${GRADE_LABELS[system as GradeSystem]} ${text}`)
    .join(' · ');
  const facts: [string, string | null][] = [
    ['Type', disciplineText(climb.disciplines) || null],
    ['Length', climb.lengthMeters ? formatLength(climb.lengthMeters) : null],
    ['Bolts', climb.bolts ? String(climb.bolts) : null],
    ['First ascent', climb.fa],
    ['Other grades', otherGrades || null],
  ];
  return (
    <View style={styles.facts}>
      {facts.map(([label, value]) => (
        <View key={label} style={styles.fact}>
          <AppText type="label" color="textSecondary" style={styles.factLabel}>
            {label}
          </AppText>
          <AppText style={styles.factValue} color={value ? 'text' : 'textSecondary'}>
            {value ?? 'Unknown'}
          </AppText>
        </View>
      ))}
    </View>
  );
}

/** The route's description, location and protection, each only if OpenBeta has it. */
export function ClimbText({ climb, description = true }: { climb: Climb; description?: boolean }) {
  return (
    <>
      {description && climb.description ? (
        <Section label="Description">
          <AppText>{climb.description}</AppText>
        </Section>
      ) : null}
      {climb.locationText ? (
        <Section label="Location">
          <AppText>{climb.locationText}</AppText>
        </Section>
      ) : null}
      {climb.protection ? (
        <Section label="Protection">
          <AppText>{climb.protection}</AppText>
        </Section>
      ) : null}
    </>
  );
}

function formatLength(meters: number): string {
  return `${Math.round(meters * 3.281)} ft (${Math.round(meters)} m)`;
}

const styles = StyleSheet.create({
  facts: { gap: Spacing.two },
  fact: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.three },
  factLabel: { width: 110 },
  factValue: { flex: 1 },
});
