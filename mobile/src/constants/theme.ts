import { Platform } from 'react-native';

// High-contrast palette for reading outdoors in sunlight.

export const Colors = {
  light: {
    text: '#000000',
    textSecondary: '#3A3D42',
    background: '#FFFFFF',
    backgroundElement: '#EEEFF2',
    /** A surface that floats over the 3D model: just off the page's white, so it doesn't glare. */
    raised: '#F7F8FA',
    border: '#C9CCD1',
    accent: '#0B57D0',
    accentText: '#FFFFFF',
    /** The Save line button: the dark theme's softer blue in both themes, calmer than the accent. */
    save: '#8AB4F8',
    saveText: '#000000',
    danger: '#B3261E',
  },
  dark: {
    text: '#FFFFFF',
    textSecondary: '#C8CBD0',
    background: '#000000',
    backgroundElement: '#1C1D20',
    raised: '#232428',
    border: '#3A3D42',
    accent: '#8AB4F8',
    accentText: '#000000',
    save: '#8AB4F8',
    saveText: '#000000',
    danger: '#F2B8B5',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
} as const;

/** Minimum height for anything tappable, for use with gloves or one hand. */
export const TapTarget = 56;
/**
 * The widest a page's column gets. A browser window is often far wider than a
 * tablet, and a column kept to 800 left most of it as margin, so on the web
 * every page and the bar across the top reach 1200.
 */
export const MaxContentWidth = Platform.OS === 'web' ? 1200 : 800;

/**
 * One color per difficulty band, easiest first. `line` is the band's color wherever a route is shown
 * by color: its line on the rock, its number, and grade bars and charts. `mark` is a deeper shade for
 * small marks on the page, like a tick, where the line color would be too pale. The light and dark
 * tints are for grade pills, which have words on them.
 */
export const Difficulty = [
  { name: 'easy', line: '#7dff5a', mark: '#639922', light: { bg: '#EAF3DE', text: '#27500A' }, dark: { bg: '#27500A', text: '#C0DD97' } },
  { name: 'moderate', line: '#3fd0ff', mark: '#378ADD', light: { bg: '#E6F1FB', text: '#0C447C' }, dark: { bg: '#0C447C', text: '#B5D4F4' } },
  { name: 'hard', line: '#ffb02e', mark: '#BA7517', light: { bg: '#FAEEDA', text: '#633806' }, dark: { bg: '#633806', text: '#FAC775' } },
  { name: 'harder', line: '#ff5a5a', mark: '#E24B4A', light: { bg: '#FCEBEB', text: '#791F1F' }, dark: { bg: '#791F1F', text: '#F7C1C1' } },
] as const;

/** Line color for a route whose grade has no band. */
export const UngradedLine = '#ffffff';
