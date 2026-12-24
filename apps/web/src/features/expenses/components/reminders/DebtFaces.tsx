import { CheckIcon } from '@/components/ui/icons';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { cn } from '@/shared/lib/cn';

/** Who an open payment is with. */
export function DebtFaces({
	face,
	size,
	reminded = false,
}: {
	face: string;
	size: number;
	/** The person has just got a reminder. */
	reminded?: boolean;
}) {
	return (
		<span aria-hidden className="relative flex shrink-0 self-start">
			<MemberAvatar name={face} size={size} />
			<CheckIcon
				strokeWidth={3.2}
				className={cn(
					'absolute -top-1.5 -right-2 size-5 rounded-full bg-brand p-1 text-on-brand ring-2 ring-background transition-[scale,opacity] duration-300 ease-[cubic-bezier(0.25,1.6,0.5,1)]',
					!reminded && 'scale-0 opacity-0',
				)}
			/>
		</span>
	);
}
