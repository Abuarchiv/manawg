import { createContext, useContext } from 'react';
import { Platform, useColorScheme } from 'react-native';

/** The ink of the light theme; also on the colour of a person in both themes. */
export const INK = '#17181a';

/**
 * Colours of `:root` and `.dark` in `apps/web/src/shared/globals.css`, under the names of that file.
 * Ink and one neutral grey carry the page, `brand` marks what is done, selected or the main action,
 * and the people bring the rest of the colour (`people.ts`).
 */
const light = {
	background: '#ffffff',
	foreground: INK,
	/** The main action and what is done or selected. */
	primary: '#0a6938',
	primaryForeground: '#ffffff',
	secondary: '#f4f4f3',
	mutedForeground: '#66686b',
	/** Pressed state of grey surfaces. */
	accent: '#eaeae7',
	border: '#e8e7e3',
	/** Outlines that carry meaning, such as an empty check circle. */
	input: '#908f8a',
	ring: INK,
	destructive: '#c22f1d',
	destructiveText: '#b32a19',
	settled: '#17784a',
	brand: '#0a6938',
	onBrand: '#ffffff',
};

export type Colors = typeof light;

const dark: Colors = {
	background: '#0f0f10',
	foreground: '#f6f5f2',
	primary: '#118348',
	primaryForeground: '#ffffff',
	secondary: '#222224',
	mutedForeground: '#a4a5a8',
	accent: '#303033',
	border: '#2b2b2e',
	input: '#77787c',
	ring: '#f6f5f2',
	destructive: '#ff8573',
	destructiveText: '#ff9c8d',
	settled: '#63d29a',
	brand: '#118348',
	onBrand: '#ffffff',
};

/** Ground of the pages outside the flat and of the splash screen; the same in both themes. */
export const STAGE = '#0a6938';

/**
 * Words and buttons on a coloured surface take the colours the web app's CSS variables give them
 * there, in both themes. `faceRing` outlines the faces on it.
 */
type Ink = { colors: Partial<Colors>; faceRing: string | null };

/** On the colour of a person: dark words, a dark button. */
export const PERSON_INK: Ink = {
	colors: {
		foreground: INK,
		mutedForeground: '#17181ac7',
		primary: INK,
		primaryForeground: '#ffffff',
		ring: INK,
	},
	faceRing: '#ffffffcc',
};
/** On brand green, when a thing is done: white words, a white button. */
export const DONE_INK: Ink = {
	colors: {
		foreground: '#ffffff',
		mutedForeground: '#ffffffd9',
		primary: '#ffffff',
		primaryForeground: '#0a6938',
		ring: '#ffffff',
	},
	faceRing: null,
};
/** On the green ground of the pages outside the flat. */
export const STAGE_INK: Ink = {
	colors: {
		foreground: '#ffffff',
		mutedForeground: '#ffffffd9',
		primary: '#ffffff',
		primaryForeground: STAGE,
		ring: '#ffffff',
	},
	faceRing: null,
};

export const InkContext = createContext<Ink | null>(null);
export const useFaceRing = () => useContext(InkContext)?.faceRing ?? null;

type Scheme = 'light' | 'dark';

export function useScheme(): Scheme {
	return useColorScheme() === 'dark' ? 'dark' : 'light';
}

export function useColors(): Colors {
	const base = useScheme() === 'dark' ? dark : light;
	const ink = useContext(InkContext);
	return ink ? { ...base, ...ink.colors } : base;
}

/**
 * One file per weight: Android does not derive weights from a custom font. The web app's 420, 560
 * and 640 are drawn with these two; `serif` is only for the headline of the pages outside the flat.
 */
export const FONT = {
	regular: 'MonaSans_400Regular',
	semibold: 'MonaSans_600SemiBold',
	serif: 'Newsreader_400Regular',
};

export const RADIUS = { control: 14, card: 20 };
export const TOUCH = 44;
/** Where the content of every page starts. */
export const GUTTER = 20;
/** Sizes of faces: on a picture, in a reply, in a row, in a strip, as a portrait. */
export const FACE = { picture: 20, reply: 32, row: 40, strip: 56, portrait: 72 };
/** Height of the main action and of fields; buttons inside content are 40. */
export const FIELD = 48;
export const BUTTON = 40;

/** The cursor and marked words of a field. Android covers the words with this colour, iOS thins it out. */
export const caret = (color: string) =>
	Platform.OS === 'android'
		? { cursorColor: color, selectionHandleColor: color, selectionColor: `${color}33` }
		: { selectionColor: color };
