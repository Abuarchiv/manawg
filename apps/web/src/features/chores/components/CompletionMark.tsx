import { CheckIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/shared/lib/cn';
import styles from './chores.module.css';

/**
 * The check of a button that completes a chore. It answers the tap at once, gives way to a spinner
 * only when the server takes its time, and draws itself when the chore is saved.
 */
export function CompletionMark({
	completing,
	completed,
	className,
	strokeWidth = 2.6,
}: {
	completing: boolean;
	completed: boolean;
	className?: string;
	strokeWidth?: number;
}) {
	const waiting = completing && !completed;
	return (
		<span
			aria-hidden
			data-icon="inline-start"
			className={cn('grid shrink-0 place-items-center *:col-start-1 *:row-start-1', className)}
		>
			<CheckIcon
				key={completed ? 'done' : 'open'}
				strokeWidth={strokeWidth}
				className={cn(
					completed && styles.drawn,
					waiting && 'animate-out opacity-60 fill-mode-forwards fade-out-0 delay-400 duration-150',
				)}
			/>
			{waiting && <Spinner className="animate-in fill-mode-both fade-in delay-400 duration-150" />}
		</span>
	);
}
