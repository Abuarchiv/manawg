import { type Messages, useTranslations } from 'next-intl';
import { type ReactNode, useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/shared/lib/cn';

export type Missing = keyof Messages['common']['form']['missing'];

/**
 * Main button of a form. While something is missing it looks inactive and the line above says
 * what; a tap then still runs the check of the form, which leads to the field.
 */
export function SubmitButton({
	missing,
	pending,
	pendingLabel,
	disabled,
	children,
	onClick,
	'aria-label': ariaLabel,
}: {
	/** What the form cannot be saved without; null once everything is there. */
	missing: Missing | null;
	pending: boolean;
	pendingLabel?: string;
	/** Locked for another reason than missing values or saving. */
	disabled?: boolean;
	children: ReactNode;
	/** Only without a form around it. */
	onClick?: () => void;
	'aria-label'?: string;
}) {
	const t = useTranslations('common.form');
	const id = useId();
	// The sentence stays while its line closes, so the sheet does not jump under the keyboard.
	const [shown, setShown] = useState(missing);
	if (missing && missing !== shown) setShown(missing);
	return (
		<div className="flex flex-col">
			<div
				aria-hidden={!missing}
				className={cn(
					'grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none',
					missing ? 'grid-rows-[1fr]' : 'grid-rows-[0fr] opacity-0',
				)}
			>
				<p id={id} className="min-h-0 overflow-hidden text-center text-sm text-muted-foreground">
					<span className="block pb-2 text-balance">{shown && t(`missing.${shown}`)}</span>
				</p>
			</div>
			<Button
				type={onClick ? 'button' : 'submit'}
				size="lg"
				onClick={onClick}
				disabled={pending || disabled}
				aria-disabled={missing ? true : undefined}
				aria-busy={pending}
				aria-label={pending ? undefined : ariaLabel}
				aria-describedby={missing ? id : undefined}
				className={cn(
					'px-[min(1.5rem,5vw)] dark:disabled:bg-accent',
					missing &&
						'bg-muted text-muted-foreground hover:bg-muted active:bg-muted dark:bg-accent dark:hover:bg-accent dark:active:bg-accent',
				)}
			>
				{pending && <Spinner data-icon="inline-start" aria-hidden />}
				{pending ? (pendingLabel ?? t('saving')) : children}
			</Button>
		</div>
	);
}
