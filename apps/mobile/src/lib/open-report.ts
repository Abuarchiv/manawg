import { router } from 'expo-router';

/** What can be reported to the operator, by the names of the server. */
export type ReportKind =
	| 'member'
	| 'expense'
	| 'chore'
	| 'shopping'
	| 'announcement'
	| 'message'
	| 'event';

export function openReport(kind: ReportKind, id: string): void {
	router.navigate({ pathname: '/report', params: { kind, id } });
}
