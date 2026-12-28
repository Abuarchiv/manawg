const VERSION = /^(\d+)\.(\d+)\.(\d+)$/;

/** Whether `current` is older than a version the server names. An answer that makes no sense never locks anybody out. */
export function isOlder(current: string, other: unknown): boolean {
	const own = VERSION.exec(current);
	const wanted = typeof other === 'string' ? VERSION.exec(other) : null;
	if (!own || !wanted) return false;
	for (const part of [1, 2, 3]) {
		const difference = Number(own[part]) - Number(wanted[part]);
		if (difference !== 0) return difference < 0;
	}
	return false;
}
