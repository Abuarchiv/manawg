import { type Messages, useTranslations } from 'next-intl';
import { type ReactNode, useId } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/shared/lib/cn';

export type Missing = keyof Messages['common']['form']['missing'];

/**
 * Main button of a form. While something is missing it looks inactive and tells screen
 * readers what; a tap then still runs the check of the form, which leads to the field.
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
	return (
		<div className="relative flex flex-col">
			<p id={id} className="sr-only">
				{missing && t(`missing.${missing}`)}
			</p>
			<Button
				type={onClick ? 'button' : 'submit'}
				size="lg"
				onClick={onClick}
				disabled={pending || disabled}
				// The keyboard stays on the button while it saves, and after it failed.
				focusableWhenDisabled={pending}
				aria-busy={pending}
				aria-label={pending ? undefined : ariaLabel}
				aria-describedby={missing ? id : undefined}
				className={cn(
					'px-[min(1.5rem,5vw)] dark:disabled:bg-accent',
					pending &&
						'pointer-events-none bg-muted text-muted-foreground dark:bg-accent motion-safe:active:scale-100',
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
