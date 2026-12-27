import { Platform } from 'react-native';

// High-contrast palette for reading outdoors in sunlight.

// Photo overlays and the active tab stay dark in both themes.
export const Guide = {
  ink: '#10231D', forest: '#182E26', lime: '#D2FE63', white: '#FFFFFF',
  glass: 'rgba(8, 24, 19, 0.72)', shadow: '0 4px 18px rgba(12, 36, 27, 0.17)',
  grades: ['#E2EDD5', '#D4E4DF', '#F1E1CB'],
} as const;

export const Colors = {
  light: {
    text: Guide.ink,
    textSecondary: '#4B6057',
    background: '#F7F8F3',
    backgroundElement: '#E5ECE3',
    raised: Guide.white,
    border: '#C1CFC5',
    accent: '#116447',
    accentText: Guide.white,
    save: Guide.lime,
    saveText: Guide.ink,
    danger: '#B3261E',
  },
  dark: {
    text: '#F6FBF6',
    textSecondary: '#BBCDC5',
    background: '#0C1715',
    backgroundElement: '#1C2D28',
    raised: '#233730',
    border: '#40584F',
    accent: '#9DE7BD',
    accentText: Guide.ink,
    save: Guide.lime,
    saveText: Guide.ink,
    danger: '#FFB4AC',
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
