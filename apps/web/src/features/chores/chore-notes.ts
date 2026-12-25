import { z } from 'zod';
import { CHORE_NOTES_MAX } from '@/features/chores/chore-limits';

/** What counts as done: trimmed, and an empty text clears it (`null`). */
export const choreNotesSchema = z
	.string()
	.trim()
	.max(CHORE_NOTES_MAX)
	.nullable()
	.transform((value) => value || null);

/** A note of two or more lines is a list to go through; null for anything shorter. */
export function noteChecklist(notes: string | null | undefined): string[] | null {
	const lines = (notes ?? '')
		.split('\n')
		.map((line) => line.trim())
		.filter(Boolean);
	return lines.length >= 2 ? lines : null;
}
