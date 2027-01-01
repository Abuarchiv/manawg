import { useLocale } from 'next-intl';
import type { ReactNode } from 'react';
import { PersonThing } from '@/components/wg/PersonThing';
import type { PlanChore } from '@/features/chores/components/chore-types';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { choreThing } from '@/shared/things';

/** Opens the sheet; the tapped photo travels along. */
/** `done`: the row says what was done, so the sheet does not ask for the next round. */
export type OpenChore = (id: string, photo: HTMLElement | null, done?: boolean) => void;

interface FaceProps {
	chore: PlanChore;
	person: string | null;
	/** The photo gives a short push when the chore is done. */
	pushed?: boolean;
	onOpen: OpenChore;
	/** What is said about the person and the day. */
	children: ReactNode;
}

const PUSH =
	'motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.3,2,0.5,1)]';
/** A face gives way a little under the finger. */
export const PRESS =
	'outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.97]';

/** Only for words no line can hold: elsewhere hyphens would split titles that wrap well. */
export const hyphenated = (title: string) => /\S{15}/.test(title) && 'hyphens-auto';

/** Width of a word in em, from the measured letters of the font. */
const wordWidth = (word: string) =>
	[...word].reduce(
		(sum, letter) =>
			sum +
			(/[mw]/i.test(letter)
				? 0.92
				: /[fijlrt]/.test(letter)
					? 0.36
					: /\p{Lu}/u.test(letter)
						? 0.68
						: 0.56),
		0,
	);
/** From here on a word is long enough to be hyphenated. */
const WIDEST_EM = 7.9;

/** Font size at which the longest word of a title fills `share` percent of its container. */
export const titleFit = (title: string, share: number) =>
	`${(share / Math.min(WIDEST_EM, Math.max(1, ...title.split(/\s+/).map(wordWidth)))).toFixed(1)}cqw`;

/** A chore as a row: its thing with the face of whoever has it, the words, and the action on the right. */
export function LineFace({
	chore,
	person,
	pushed,
	onOpen,
	action,
	whole = false,
	children,
}: FaceProps & {
	action?: ReactNode;
	/** The words keep their room on a narrow phone too; the action moves below them. */
	whole?: boolean;
}) {
	const locale = useLocale() as Locale;
	return (
		<>
			<button
				type="button"
				tabIndex={0}
				aria-haspopup="dialog"
				onClick={(event) => onOpen(chore.id, event.currentTarget.querySelector('img'))}
				className={cn(
					'flex min-h-12 min-w-[min(4.5rem+11ch,100%)] flex-1 items-center gap-3 rounded-2xl text-left',
					!whole && 'max-[350px]:min-w-[min(4.5rem+6ch,100%)]',
					PRESS,
				)}
			>
				<PersonThing
					things={[choreThing(chore.title, locale)]}
					name={person ?? undefined}
					className={cn(PUSH, pushed && 'motion-safe:scale-110 motion-safe:-rotate-6')}
				/>
				<span className="flex min-w-0 flex-1 flex-col gap-0.5 py-1.5">
					<span
						data-slot="item-title"
						className={cn(
							'line-clamp-3 text-body font-semibold [overflow-wrap:break-word]',
							hyphenated(chore.title),
						)}
					>
						{chore.title}
					</span>
					<span className="min-w-0 text-meta text-muted-foreground [overflow-wrap:break-word]">
						{children}
					</span>
				</span>
			</button>
			{action && (
				<span data-slot="item-actions" className="flex shrink-0 items-center py-2">
					{action}
				</span>
			)}
		</>
	);
}
