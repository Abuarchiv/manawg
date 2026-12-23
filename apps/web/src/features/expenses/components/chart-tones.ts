import type { ExpenseCategory } from '@/features/expenses/expense-categories';

/**
 * Colours for the parts of a sum, used through `currentColor` in a bar, a ring and the marks next
 * to the names. Strong enough for thin shapes on the white and on the dark canvas.
 */
const CHART_TONES = [
	'text-[oklch(0.47_0.13_250)] dark:text-[oklch(0.73_0.11_250)]',
	'text-[oklch(0.5_0.11_165)] dark:text-[oklch(0.76_0.11_165)]',
	'text-[oklch(0.52_0.15_330)] dark:text-[oklch(0.75_0.12_330)]',
	'text-[oklch(0.57_0.17_40)] dark:text-[oklch(0.76_0.13_48)]',
	'text-[oklch(0.44_0.02_260)] dark:text-[oklch(0.8_0.02_260)]',
	'text-[oklch(0.6_0.12_90)] dark:text-[oklch(0.84_0.13_95)]',
	'text-[oklch(0.58_0.1_215)] dark:text-[oklch(0.84_0.08_210)]',
	'text-[oklch(0.42_0.14_295)] dark:text-[oklch(0.7_0.14_295)]',
] as const;

/** The tone of the part at `index`; more parts than tones start over. */
export function chartTone(index: number): string {
	return CHART_TONES[index % CHART_TONES.length] ?? CHART_TONES[0];
}

/**
 * Colour of a category in the ring of a month: the hue of the ground behind its large picture
 * (CATEGORY_GROUNDS), strong enough for a thin line on the white and on the dark canvas.
 */
export const CATEGORY_TONES: Record<ExpenseCategory, string> = {
	groceries: 'text-[oklch(0.62_0.17_140)] dark:text-[oklch(0.8_0.17_138)]',
	household: 'text-[oklch(0.58_0.19_290)] dark:text-[oklch(0.76_0.13_290)]',
	housing: 'text-[oklch(0.6_0.15_250)] dark:text-[oklch(0.78_0.11_248)]',
	leisure: 'text-[oklch(0.62_0.21_5)] dark:text-[oklch(0.77_0.14_2)]',
	transport: 'text-[oklch(0.65_0.18_48)] dark:text-[oklch(0.8_0.14_60)]',
	other: 'text-[oklch(0.66_0.14_88)] dark:text-[oklch(0.88_0.16_95)]',
};
