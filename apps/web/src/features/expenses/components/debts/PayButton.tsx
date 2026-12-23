import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { CheckIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/shared/lib/cn';

export type PayState = 'checking' | 'ready' | 'saving' | 'done';

/** Main button of the payment sheet: turns yellow once the payment is recorded. */
export function PayButton({
	state,
	onPay,
	children,
}: {
	state: PayState;
	onPay: () => void;
	children: ReactNode;
}) {
	return (
		<Button
			size="lg"
			disabled={state !== 'ready'}
			focusableWhenDisabled
			aria-busy={state === 'checking' || state === 'saving'}
			onClick={onPay}
			className={cn(
				'w-full text-balance transition-colors duration-240 aria-disabled:pointer-events-none',
				state === 'checking' && 'bg-muted text-muted-foreground dark:bg-accent',
				state === 'done' && 'bg-yellow text-on-yellow',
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
