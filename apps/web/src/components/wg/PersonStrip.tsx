import type { ReactNode } from 'react';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { cn } from '@/shared/lib/cn';

/** The people of the flat side by side; more than fit stand in a second row. */
export function PersonStrip({ children, label }: { children: ReactNode; label?: string }) {
	return (
		<ul
			aria-label={label}
			className="-mx-2 grid grid-cols-[repeat(auto-fill,minmax(76px,1fr))] gap-x-1 gap-y-2 py-1"
		>
			{children}
		</ul>
	);
}

/** One person in the strip: the face, below it the words. */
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
		<li className="flex min-w-0">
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
					'flex w-full min-w-0 flex-col items-center gap-1.5 rounded-2xl py-1 text-center outline-none',
					onOpen &&
						'focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.95]',
				)}
			>
				<MemberAvatar name={name} size={56} />
				{children}
			</Field>
		</li>
	);
}
