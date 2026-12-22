import { useColorScheme } from 'react-native';

/**
 * Colour carries one of two meanings: `accent` marks today and the main action of a screen, and the
 * member colours in `people.ts` say who. Everything else stays neutral.
 */
const light = {
	background: '#f2f2f5',
	foreground: '#17171b',
	card: '#ffffff',
	muted: '#e8e8ed',
	mutedForeground: '#64646d',
	border: '#e4e4ea',
	ring: '#8c8c97',
	/** Only for placeholders of large figures; too light for text. */
	faint: '#b4b4be',
	accent: '#ffd21f',
	accentForeground: '#17171b',
	destructive: '#d93a26',
	destructiveText: '#bf2f1c',
};

export type Colors = typeof light;

const dark: Colors = {
	background: '#0d0d10',
	foreground: '#f6f6f8',
	card: '#222229',
	muted: '#33333c',
	mutedForeground: '#a3a3ad',
	border: '#393943',
	ring: '#7c7c88',
	faint: '#5c5c67',
	accent: '#ffd21f',
	accentForeground: '#17171b',
	destructive: '#d93a26',
	destructiveText: '#ff9a85',
};

type Scheme = 'light' | 'dark';

export function useScheme(): Scheme {
	return useColorScheme() === 'dark' ? 'dark' : 'light';
}

export function useColors(): Colors {
	return useScheme() === 'dark' ? dark : light;
}

/** One file per weight: Android does not derive weights from a custom font. */
export const FONT = {
	regular: 'Figtree_400Regular',
	medium: 'Figtree_500Medium',
	semibold: 'Figtree_600SemiBold',
	bold: 'Figtree_700Bold',
	heavy: 'Figtree_800ExtraBold',
};

export const RADIUS = { control: 14, card: 20 };
export const TOUCH = 44;
/** Side margin of every screen and the inner margin of every row. */
export const GUTTER = 16;
