// How many photos a scan should aim for, and the fewest it can upload with,
// from the wall's size. The capture checklist asks for one photo per step along
// the wall, starting and ending a step past each edge; 16 was enough for a first
// model and the best one used 47. Each target stays well above its minimum. Only
// the in-app camera lane asks the wall's size; uploads go straight to picking
// photos, so they're held to the medium wall's minimum.

import type { Units } from './units';

export type WallSize = 'small' | 'medium' | 'large';

export interface WallSizeOption {
  size: WallSize;
  label: string;
  /** The "Aim for about …" photo count. */
  photos: number;
  /** The fewest photos a scan of this wall can upload with (#52). */
  minimum: number;
}

export const WALL_SIZES: WallSizeOption[] = [
  { size: 'small', label: 'Small', photos: 20, minimum: 7 },
  { size: 'medium', label: 'Medium', photos: 30, minimum: 10 },
  { size: 'large', label: 'Large', photos: 50, minimum: 16 },
];

/** A wall size in words for picking one, in the climber's units. The sizes are drawn at 10 m and 20 m: about 30 ft and 65 ft. */
export function wallSizeDetail(size: WallSize, units: Units): string {
  const feet = units === 'feet';
  if (size === 'small') return `Up to about ${feet ? '30 ft' : '10 m'} wide, a route or two`;
  if (size === 'medium') return `About ${feet ? '30–65 ft' : '10–20 m'} wide, a handful of routes`;
  return `Wider than about ${feet ? '65 ft' : '20 m'}, or very tall`;
}

/** The same sizes in a few words, for where there's less room. */
export function wallSizeNote(size: WallSize, units: Units): string {
  const feet = units === 'feet';
  if (size === 'small') return `up to ${feet ? '30 ft' : '10 m'} wide`;
  if (size === 'medium') return `${feet ? '30 to 65 ft' : '10 to 20 m'} wide`;
  return 'wider, or very tall';
}

/** The minimum for a scan whose wall size wasn't asked, like an upload: the medium wall's. */
export const UNKNOWN_SIZE_MINIMUM = 10;

export function photoTarget(size: WallSize): number {
  return WALL_SIZES.find((s) => s.size === size)?.photos ?? WALL_SIZES[1].photos;
}

/** The fewest photos a scan can upload with, from its wall's size if it was asked. */
export function minimumPhotos(size: WallSize | null | undefined): number {
  return WALL_SIZES.find((s) => s.size === size)?.minimum ?? UNKNOWN_SIZE_MINIMUM;
}
