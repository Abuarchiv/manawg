'use client';

import type { ReactNode } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { DrawerFooter } from '@/components/ui/drawer';
import { type Missing, SubmitButton } from '@/components/wg/SubmitButton';

/** Form in a sheet: the fields scroll, error and save button stay in view. */
export function SheetForm({
	id,
	saveLabel,
	missing,
	pending,
	error,
	onSubmit,
	children,
}: {
	id: string;
	saveLabel: string;
	missing: Missing | null;
	pending: boolean;
	error: string | null;
	onSubmit: () => void;
	children: ReactNode;
}) {
	return (
		<form
			id={id}
			onSubmit={(event) => {
				event.preventDefault();
				if (pending) return;
				if (!missing) onSubmit();
				else event.currentTarget.querySelector<HTMLElement>(':is(input,textarea):invalid')?.focus();
			}}
			noValidate
			className="flex min-h-0 flex-col"
		>
			{/* The fields run out softly above the button, so it shows that there is more. The focused
			    field stops above that edge, where the last one ends too. */}
			<div className="flex min-h-0 scroll-pb-4 flex-col gap-3 overflow-y-auto overscroll-contain px-5 pt-1 pb-4 mask-b-from-[calc(100%-1rem)]">
				{children}
			</div>
			<DrawerFooter className="gap-3 px-[min(1.25rem,5vw)] pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
				{error && (
					<Alert variant="destructive" className="max-h-[35dvh] overflow-y-auto">
						<AlertDescription>{error}</AlertDescription>
					</Alert>
				)}
				<SubmitButton missing={missing} pending={pending}>
					{saveLabel}
				</SubmitButton>
			</DrawerFooter>
		</form>
	);
}
