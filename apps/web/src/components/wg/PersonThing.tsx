import { CheckIcon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
import { memberTint } from '@/components/wg/MemberAvatar';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';

/**
 * What somebody did, on the colour of that person: one picture says both, so no face stands next to
 * it. The words beside it name the person. Two of several things share the round.
 */
export function PersonThing({
	things,
	name,
	size = 48,
	done = false,
	className,
}: {
	things: readonly Thing[];
	/** Without one the ground stays grey. */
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
				'relative flex shrink-0 items-center justify-center rounded-full bg-secondary',
				className,
			)}
			style={{ ...(name ? memberTint(name) : {}), width: size, height: size }}
		>
			{things.slice(0, 2).map((thing, index) => (
				<ThingPhoto
					key={thing}
					thing={thing}
					box={size * (pair ? 0.62 : 0.92)}
					className={cn(pair && (index ? 'mt-2.5 -ml-3' : '-mt-2.5'))}
				/>
			))}
			{done && (
				<span className="absolute -right-0.5 -bottom-0.5 flex size-5 items-center justify-center rounded-full border-2 border-background bg-foreground text-background">
					<CheckIcon className="size-2.5" strokeWidth={3.5} />
				</span>
			)}
		</span>
	);
}
