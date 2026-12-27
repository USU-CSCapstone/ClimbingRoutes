import { Platform } from 'react-native';

// High-contrast palette for reading outdoors in sunlight.

// Fixed colors on photos, terrain and route labels work in both themes.
export const Guide = {
  ink: '#202a26', forest: '#293530', lime: '#eddbc0', white: '#ffffff',
  glass: 'rgba(19, 29, 25, 0.70)', shadow: '0 3px 12px rgba(28, 31, 25, 0.12)',
  grades: ['#e0e9d6', '#d4e3df', '#f0dfca'],
  lines: ['#a2dff4', '#ffbe64', '#cdec8e'],
  backdrop: '#293530',
} as const;

export const Colors = {
  light: {
    text: '#302e29',
    textSecondary: '#706c63',
    background: '#faf9f5',
    backgroundElement: '#efede5',
    raised: Guide.white,
    border: '#dfddd3',
    accent: '#93482e',
    accentText: Guide.white,
    selected: '#f4e7dc',
    pine: '#345948',
    sage: '#e7eee4',
    save: '#ebc697',
    saveText: Guide.ink,
    danger: '#ac2d21',
  },
  dark: {
    text: '#f5f3eb',
    textSecondary: '#c4c4b9',
    background: '#171c1a',
    backgroundElement: '#29312e',
    raised: '#222a27',
    border: '#424b46',
    accent: '#f5b291',
    accentText: Guide.ink,
    selected: '#49362e',
    pine: '#acd4bb',
    sage: '#2d4036',
    save: '#ebc697',
    saveText: Guide.ink,
    danger: '#ffb4ac',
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
 * every page reach 1200.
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
