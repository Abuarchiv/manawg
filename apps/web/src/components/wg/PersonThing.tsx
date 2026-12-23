import { CheckIcon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';

/**
 * Leading picture of a row about something a person did: the thing on a light ground and that person
 * as a small face on its corner. Two of several things share the ground.
 */
export function PersonThing({
	things,
	name,
	size = 48,
	done = false,
	className,
}: {
	things: readonly Thing[];
	/** Without one there is no face. */
	name?: string | undefined;
	size?: number;
	done?: boolean;
	className?: string | undefined;
}) {
	const pair = things.length > 1;
	return (
		<span
			aria-hidden
			className={cn(
				'relative flex shrink-0 items-center justify-center rounded-[0.875rem] bg-secondary dark:bg-accent',
				className,
			)}
			style={{ width: size, height: size }}
		>
			{things.slice(0, 2).map((thing, index) => (
				<ThingPhoto
					key={thing}
					thing={thing}
					box={size * (pair ? 0.58 : 0.8)}
					className={cn(pair && (index ? 'mt-2.5 -ml-3' : '-mt-2.5'))}
				/>
			))}
			{done ? (
				<span className="absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full bg-yellow text-on-yellow ring-2 ring-background">
					<CheckIcon className="size-2.5" strokeWidth={4} />
				</span>
			) : (
				name && (
					<MemberAvatar
						name={name}
						size={20}
						className="absolute -right-1 -bottom-1 ring-2 ring-background"
					/>
				)
			)}
		</span>
	);
}
