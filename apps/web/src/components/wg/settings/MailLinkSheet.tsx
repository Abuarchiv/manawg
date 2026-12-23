'use client';

import { useTranslations } from 'next-intl';
import type { FormEvent, ReactNode } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
	Drawer,
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
} from '@/components/ui/drawer';
import { CheckIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { SheetBar } from '@/components/wg/SheetBar';

/** Sheet for a change that is confirmed by mail: explains it, sends it, then says what to do with the mail. */
export function MailLinkSheet({
	open,
	onOpenChange,
	title,
	explain,
	submitLabel,
	busy,
	error,
	sent,
	onSubmit,
	children,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	explain: string;
	submitLabel: string;
	busy: boolean;
	error: string | null;
	/** What was sent; replaces the form. */
	sent: string | null;
	onSubmit: () => void;
	children?: ReactNode;
}) {
	const t = useTranslations('settings.actions');
	return (
		<Drawer open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
			<DrawerContent>
				<SheetBar title={title} />
				{sent ? (
					<>
						<output className="flex flex-col items-center gap-4 overflow-y-auto px-6 pt-4 pb-8 text-center text-body text-balance [overflow-wrap:anywhere]">
							<span className="motion-safe:animate-story-check flex size-18 shrink-0 items-center justify-center rounded-full bg-yellow text-on-yellow">
								<CheckIcon className="size-9" strokeWidth={2.6} aria-hidden />
							</span>
							{sent}
						</output>
						<DrawerFooter>
							<DrawerClose render={<Button type="button" size="lg" />}>{t('done')}</DrawerClose>
						</DrawerFooter>
					</>
				) : (
					<form
						noValidate
						className="flex min-h-0 flex-col"
						onSubmit={(event: FormEvent) => {
							event.preventDefault();
							if (!busy) onSubmit();
						}}
					>
						<div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-5 pt-2 pb-6">
							<DrawerDescription className="text-body text-wrap [overflow-wrap:anywhere]">
								{explain}
							</DrawerDescription>
							{children}
							{error && (
								<Alert variant="destructive">
									<AlertDescription>{error}</AlertDescription>
								</Alert>
							)}
						</div>
						<DrawerFooter>
							<Button
								type="submit"
								size="lg"
								className="px-[min(1.5rem,5vw)] hyphens-auto [overflow-wrap:anywhere]"
								disabled={busy}
							>
								{busy && <Spinner aria-hidden />}
								{submitLabel}
							</Button>
						</DrawerFooter>
					</form>
				)}
			</DrawerContent>
		</Drawer>
	);
}
