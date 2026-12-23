import { CheckIcon } from '@/components/ui/icons';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { cn } from '@/shared/lib/cn';

export interface DebtFacesProps {
	face: string;
	/** Who gets the money, when neither of the two is the person looking at it. */
	badge?: string | undefined;
}

/** Who an open payment is with. */
export function DebtFaces({
	face,
	badge,
	size,
	reminded = false,
}: DebtFacesProps & {
	size: number;
	/** The person has just got a reminder. */
	reminded?: boolean;
}) {
	return (
		<span aria-hidden className="relative flex shrink-0 self-start">
			<MemberAvatar name={face} size={size} className="ring-3 ring-white dark:ring-background" />
			{badge && (
				<MemberAvatar
					name={badge}
					size={Math.round(size * 0.46)}
					className="absolute -right-2 -bottom-1 ring-3 ring-white dark:ring-background"
				/>
			)}
			<CheckIcon
				strokeWidth={3.2}
				className={cn(
					'absolute -top-1.5 -right-2 size-8 rounded-full bg-yellow p-1.5 text-on-yellow ring-3 ring-white transition-[scale,opacity] duration-300 ease-[cubic-bezier(0.25,1.6,0.5,1)] dark:ring-background',
					!reminded && 'scale-0 opacity-0',
				)}
			/>
		</span>
	);
}
