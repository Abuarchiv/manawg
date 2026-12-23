import type { ReactNode } from 'react';
import { memberTint } from '@/components/wg/MemberAvatar';
import { cn } from '@/shared/lib/cn';

/** The people of the flat as one strip of colour fields; more than fit are swiped along. */
export function PersonStrip({ children, label }: { children: ReactNode; label?: string }) {
	return (
		<ul
			aria-label={label}
			className="-mx-5 flex gap-0.5 overflow-x-auto overscroll-x-contain px-5 [scrollbar-width:none]"
		>
			{children}
		</ul>
	);
}

/** One person in the strip: a small word at the top, what counts large at the bottom. */
export function PersonField({
	name,
	onOpen,
	children,
}: {
	name: string;
	onOpen?: () => void;
	children: ReactNode;
}) {
	const Field = onOpen ? 'button' : 'span';
	return (
		<li className="group/field flex min-w-17 flex-1 basis-0">
			<Field
				{...(onOpen && {
					type: 'button' as const,
					onClick: (event: { currentTarget: HTMLElement }) => {
						// Safari gives a tapped button no focus, and the sheet hands it back on closing.
						event.currentTarget.focus({ preventScroll: true });
						onOpen();
					},
				})}
				className={cn(
					'flex min-h-24 w-full min-w-0 flex-col justify-between gap-2 p-3 text-left text-[#17181a]! outline-none group-first/field:rounded-l-3xl group-last/field:rounded-r-3xl',
					onOpen &&
						'focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset motion-safe:transition-[filter] motion-safe:duration-150 active:brightness-95',
				)}
				style={memberTint(name)}
			>
				{children}
			</Field>
		</li>
	);
}
