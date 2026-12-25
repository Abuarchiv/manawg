import type { ReactNode, Ref } from 'react';

/** The question of a step; the wizard moves focus here when the step changes. */
export function ImportStepHeading({
	headingRef,
	hint,
	children,
}: {
	headingRef: Ref<HTMLHeadingElement>;
	hint?: ReactNode;
	children: ReactNode;
}) {
	return (
		<div className="flex flex-col gap-1.5">
			<h2
				// The vw limit keeps the longest word on the page at 320 px with 200 % text.
				ref={headingRef}
				tabIndex={-1}
				className="scroll-mt-24 text-[min(1.75rem,14vw)] leading-tight font-bold tracking-tight text-balance outline-none"
			>
				{children}
			</h2>
			{hint && <p className="text-body text-pretty text-muted-foreground">{hint}</p>}
		</div>
	);
}
