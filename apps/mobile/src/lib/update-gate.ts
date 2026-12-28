const VERSION = /^(\d+)\.(\d+)\.(\d+)$/;

/** Whether `current` is older than the server still supports. An answer that makes no sense never locks anybody out. */
export function isOutdated(current: string, minimum: unknown): boolean {
	const own = VERSION.exec(current);
	const wanted = typeof minimum === 'string' ? VERSION.exec(minimum) : null;
	if (!own || !wanted) return false;
	for (const part of [1, 2, 3]) {
		const difference = Number(own[part]) - Number(wanted[part]);
		if (difference !== 0) return difference < 0;
	}
	return false;
}
