'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DrawerFooter } from '@/components/ui/drawer';
import { Spinner } from '@/components/ui/spinner';

/** Form in a sheet: the fields scroll, error and save button stay in view. */
export function SheetForm({
	id,
	saveLabel,
	canSave,
	pending,
	error,
	onSubmit,
	children,
}: {
	id: string;
	saveLabel: string;
	canSave: boolean;
	pending: boolean;
	error: string | null;
	onSubmit: () => void;
	children: ReactNode;
}) {
	const t = useTranslations('chores.form');
	return (
		<form
			id={id}
			onSubmit={(event) => {
				event.preventDefault();
				if (canSave && !pending) onSubmit();
			}}
			noValidate
			className="flex min-h-0 flex-col"
		>
			{/* The fields run out softly above the button, so it shows that there is more. */}
			<div className="flex min-h-0 flex-col gap-4 overflow-y-auto overscroll-contain px-5 pt-1 pb-6 mask-b-from-[calc(100%-1.5rem)]">
				{children}
			</div>
			<DrawerFooter className="gap-3 px-[min(1.25rem,5vw)] pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
				{error && (
					<Alert variant="destructive" className="max-h-[35dvh] overflow-y-auto">
						<AlertDescription>{error}</AlertDescription>
					</Alert>
				)}
				<Button
					type="submit"
					size="lg"
					disabled={!canSave || pending}
					aria-busy={pending}
					className="px-[min(1.5rem,5vw)]"
				>
					{pending && <Spinner data-icon="inline-start" aria-hidden />}
					{pending ? t('saving') : saveLabel}
				</Button>
			</DrawerFooter>
		</form>
	);
}
