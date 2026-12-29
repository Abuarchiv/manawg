import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { CheckIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/shared/lib/cn';

export type PayState = 'checking' | 'ready' | 'saving' | 'done';

/** Main button of the payment sheet: turns green once the payment is recorded. */
export function PayButton({
	state,
	disabled = false,
	onPay,
	children,
}: {
	state: PayState;
	/** The amount cannot be recorded. */
	disabled?: boolean;
	onPay: () => void;
	children: ReactNode;
}) {
	return (
		<Button
			size="lg"
			disabled={disabled || state !== 'ready'}
			focusableWhenDisabled
			aria-busy={state === 'checking' || state === 'saving'}
			onClick={onPay}
			className={cn(
				'w-full text-balance transition-colors duration-240 aria-disabled:pointer-events-none',
				(state === 'checking' || (disabled && state === 'ready')) &&
					'bg-muted text-muted-foreground dark:bg-accent',
				state === 'done' && 'bg-brand text-on-brand',
			)}
		>
			{(state === 'checking' || state === 'saving') && <Spinner aria-hidden />}
			{state === 'done' && (
				<CheckIcon aria-hidden strokeWidth={3} className="motion-safe:animate-story-check" />
			)}
			{children}
		</Button>
	);
}
