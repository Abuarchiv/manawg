import dynamic from 'next/dynamic';
import { useId } from 'react';
import { whenOnline } from '@/shared/lib/when-online';

/** Few chores have such a note, so the box stays out of the first load. */
const Checkbox = dynamic(
	whenOnline(() =>
		import('@/components/animate-ui/components/base/checkbox').then((module) => module.Checkbox),
	),
	{ ssr: false, loading: () => <span className="size-6 shrink-0" /> },
);

/** The lines of a note to tick while at it. Nothing is stored and nothing waits for a tick. */
export function NoteChecklist({ lines }: { lines: string[] }) {
	const id = useId();
	return (
		<ul className="flex flex-col">
			{lines.map((line, index) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: the lines do not move, and two may be equal
				<li key={index}>
					<label htmlFor={`${id}-${index}`} className="flex min-h-11 items-center gap-3 py-1.5">
						<Checkbox id={`${id}-${index}`} />
						<span className="min-w-0 flex-1 text-body [overflow-wrap:anywhere]">{line}</span>
					</label>
				</li>
			))}
		</ul>
	);
}
