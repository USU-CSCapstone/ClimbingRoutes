// Lengths and distances in the units the climber picked in Settings.
// OpenBeta gives route lengths in meters; the distance filter works in miles.

export type Units = 'feet' | 'meters';

const FEET_PER_METER = 3.281;
const KM_PER_MILE = 1.609;

/** A route's length with the picked unit first and the other after it: "49 ft (15 m)" or "15 m (49 ft)". */
export function lengthText(meters: number, units: Units): string {
  const feet = `${Math.round(meters * FEET_PER_METER)} ft`;
  const metric = `${Math.round(meters)} m`;
  return units === 'feet' ? `${feet} (${metric})` : `${metric} (${feet})`;
}

/** One of the distance filter's steps: "25 mi", or as a round number of kilometers, "40 km". */
export function distanceText(miles: number, units: Units): string {
  if (units === 'feet') return `${miles} mi`;
  // Two figures is plenty for "within about this far": 16, 40, 80, 160, 400.
  return `${Number((miles * KM_PER_MILE).toPrecision(2))} km`;
}
