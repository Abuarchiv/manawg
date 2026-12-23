import type { ReactNode } from 'react';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { cn } from '@/shared/lib/cn';

/** The people of the flat side by side; more than fit are swiped along. */
export function PersonStrip({ children, label }: { children: ReactNode; label?: string }) {
	return (
		<ul
			aria-label={label}
			className="-mx-5 flex gap-1 overflow-x-auto overscroll-x-contain px-5 py-1 [scrollbar-width:none]"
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
		<li className="flex min-w-17 flex-1 basis-0">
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
