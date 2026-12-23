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

/** A category keeps its colour in every month, whatever its place in the ring. */
export const CATEGORY_TONES: Record<ExpenseCategory, string> = {
	groceries: CHART_TONES[1],
	household: CHART_TONES[3],
	housing: CHART_TONES[0],
	leisure: CHART_TONES[2],
	transport: CHART_TONES[5],
	other: CHART_TONES[7],
};
