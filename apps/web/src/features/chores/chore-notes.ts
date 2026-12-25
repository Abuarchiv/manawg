import { z } from 'zod';
import { CHORE_NOTES_MAX } from '@/features/chores/chore-limits';

/** What counts as done: trimmed, and an empty text clears it (`null`). */
export const choreNotesSchema = z
	.string()
	.trim()
	.max(CHORE_NOTES_MAX)
	.nullable()
	.transform((value) => value || null);
