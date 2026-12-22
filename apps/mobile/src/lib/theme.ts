import { useColorScheme } from 'react-native';

/** The shadcn Neutral tokens of `apps/web/src/shared/globals.css` as sRGB. */
const light = {
	background: '#ffffff',
	foreground: '#0a0a0a',
	card: '#ffffff',
	primary: '#171717',
	primaryForeground: '#fafafa',
	muted: '#f5f5f5',
	mutedForeground: '#696969',
	border: '#e5e5e5',
	input: '#8f8f8f',
	settled: '#14874e',
	destructive: '#e7000b',
	destructiveText: '#c10007',
};

export type Colors = typeof light;

const dark: Colors = {
	background: '#0a0a0a',
	foreground: '#fafafa',
	card: '#171717',
	primary: '#e5e5e5',
	primaryForeground: '#171717',
	muted: '#262626',
	mutedForeground: '#a1a1a1',
	border: '#262626',
	input: '#717171',
	settled: '#47b777',
	destructive: '#ff6467',
	destructiveText: '#ffa2a2',
};

export type Scheme = 'light' | 'dark';

export function useScheme(): Scheme {
	return useColorScheme() === 'dark' ? 'dark' : 'light';
}

export function useColors(): Colors {
	return useScheme() === 'dark' ? dark : light;
}

export const RADIUS = { control: 10, card: 14 };
export const TOUCH = 44;
