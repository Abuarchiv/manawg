/** Keys of the plan page's pending set; the hooks that start a request and the views that show its spinner share them. */
export const pendingKeys = {
	swap: (choreId: string): string => `${choreId}:swap`,
	take: (choreId: string): string => `${choreId}:take`,
	edit: (choreId: string): string => `${choreId}:edit`,
	skip: (choreId: string): string => `${choreId}:skip`,
	undo: (choreId: string): string => `${choreId}:undo`,
	/** Confirmed by the server; the row still shows its check before the plan moves on. */
	completed: (choreId: string): string => `${choreId}:completed`,
	absenceRemove: (absenceId: string): string => `absence:${absenceId}:remove`,
	absenceChange: (absenceId: string): string => `absence:${absenceId}:change`,
	ABSENCE_ADD: 'absence:add',
	CHORE_ADD: 'chore:add',
} as const;
