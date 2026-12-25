/** A note of two or more lines is a list to go through; null for anything shorter. */
export function noteChecklist(notes: string | null | undefined): string[] | null {
	const lines = (notes ?? '')
		.split('\n')
		.map((line) => line.trim())
		.filter(Boolean);
	return lines.length >= 2 ? lines : null;
}
