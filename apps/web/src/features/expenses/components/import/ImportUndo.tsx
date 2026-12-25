'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { UndoIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { RemoveMenu } from '@/components/wg/settings/rows';
import { useWg } from '@/components/wg/WgContextProvider';
import { NETWORK_ERROR_CODE } from '@/core/http/error-codes';
import { apiFetch } from '@/core/infra/api-client';
import { type Message, useMessage } from '@/shared/i18n/message';

const UNDO_ERRORS: Readonly<Record<string, Message>> = {
	import_settled: { key: 'expenses-import.undo.errors.settled' },
	not_owner: { key: 'expenses-import.undo.errors.notOwner' },
	import_not_found: { key: 'expenses-import.undo.errors.notFound' },
	[NETWORK_ERROR_CODE]: { key: 'common.errors.network' },
};

function undoErrorMessage(error: string): Message {
	return UNDO_ERRORS[error] ?? { key: 'expenses-import.undo.errors.fallback' };
}

/** How many expenses an undo removed; unknown when its first answer was lost. */
export type RemovedCount = number | 'unknown';

/** The row may stand behind the tab bar by the time the answer is there. */
function reveal(node: HTMLElement | null): void {
	node?.scrollIntoView({ block: 'nearest' });
}

/** Takes back everything an import created. Asks first, because it removes expenses. */
export function ImportUndo({
	importId,
	description,
	onUndone,
}: {
	importId: string;
	/** Which of several imports this is; in their list the undo stands in the menu of the row. */
	description?: string;
	/** The caller shows the result itself. */
	onUndone?: (removed: RemovedCount) => void;
}) {
	const { wg, identity } = useWg();
	const t = useTranslations('expenses-import.undo');
	const renderMessage = useMessage();
	const [asking, setAsking] = useState(false);
	const [pending, setPending] = useState(false);
	// null: not undone yet; 'unknown': undone, but the first answer was lost so the count is not.
	const [removed, setRemoved] = useState<RemovedCount | null>(null);
	const [error, setError] = useState<Message | null>(null);
	const pendingRef = useRef(false);
	// An attempt that ended without an answer may still have deleted everything.
	const uncertainRef = useRef(false);
	// The button is disabled and then gone once the undo runs; its place takes the focus then.
	const placeRef = useRef<HTMLDivElement>(null);

	async function undo(): Promise<void> {
		if (pendingRef.current) return;
		pendingRef.current = true;
		setPending(true);
		setError(null);
		try {
			const res = await apiFetch<{ removed: number }>(
				`/api/wg/${encodeURIComponent(wg.shareCode)}/imports/${encodeURIComponent(importId)}`,
				{ method: 'DELETE', memberId: identity.memberId },
			);
			const gone: RemovedCount | null = res.ok
				? res.data.removed
				: res.error === 'import_not_found' && uncertainRef.current
					? 'unknown'
					: null;
			if (gone !== null) {
				setRemoved(gone);
				onUndone?.(gone);
			} else if (!res.ok) {
				uncertainRef.current = res.status === 0 || res.status >= 500;
				setError(undoErrorMessage(res.error));
			}
		} finally {
			pendingRef.current = false;
			setPending(false);
		}
	}

	return (
		<>
			<div ref={placeRef} tabIndex={-1} className="max-w-full text-sm outline-none">
				{removed === null ? (
					description ? (
						<RemoveMenu
							label={t('actionsAria', { description })}
							action={t('button')}
							icon={UndoIcon}
							onSelect={() => setAsking(true)}
							busy={pending}
						/>
					) : (
						<Button
							type="button"
							variant="ghost"
							disabled={pending}
							onClick={() => setAsking(true)}
						>
							{pending && <Spinner data-icon="inline-start" aria-hidden />}
							{t('button')}
						</Button>
					)
				) : (
					<output className="text-pretty text-muted-foreground">
						{removed === 'unknown' ? t('doneUnknown') : t('done', { count: removed })}
					</output>
				)}
			</div>
			{error && (
				<p
					role="alert"
					ref={reveal}
					className="scroll-mb-[calc(var(--app-nav-height)+0.75rem)] w-full text-sm text-pretty text-destructive-text"
				>
					{renderMessage(error)}
				</p>
			)}
			<AlertDialog open={asking} onOpenChange={setAsking}>
				<AlertDialogContent
					finalFocus={() => placeRef.current?.querySelector('button:enabled') ?? placeRef.current}
				>
					<AlertDialogHeader>
						<AlertDialogTitle className="hyphens-auto [overflow-wrap:break-word]">
							{t('title')}
						</AlertDialogTitle>
						<AlertDialogDescription>{t('body')}</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel className="min-h-11">{t('cancel')}</AlertDialogCancel>
						<AlertDialogAction
							variant="destructive"
							className="min-h-11"
							onClick={() => {
								void undo();
								setAsking(false);
							}}
						>
							{t('confirm')}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	);
}
