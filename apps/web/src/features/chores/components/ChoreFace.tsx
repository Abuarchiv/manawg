import type { CSSProperties, ReactNode } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { PersonThing } from '@/components/wg/PersonThing';
import type { PlanChore } from '@/features/chores/components/chore-types';
import { cn } from '@/shared/lib/cn';
import { choreThing } from '@/shared/things';

/** Opens the sheet; the tapped photo travels along. */
export type OpenChore = (id: string, photo: HTMLElement | null) => void;

export interface FaceProps {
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

/**
 * A poster title gets as large as its longest word allows: 55 % of the poster are for the words,
 * all of it where a large text size leaves no room for the photo.
 */
const POSTER_TITLE =
	'text-[length:max(1.125rem,min(var(--size),var(--fit)))] @max-[14rem]:text-[length:min(var(--size),calc(var(--fit)*1.55))] leading-[1.1] font-cut';
/** Font size at which the longest word of a title fills `share` percent of its container. */
export const titleFit = (title: string, share: number) =>
	`${(share / Math.min(WIDEST_EM, Math.max(1, ...title.split(/\s+/).map(wordWidth)))).toFixed(1)}cqw`;

function FaceText({
	chore,
	large = false,
	children,
}: Pick<FaceProps, 'chore' | 'children'> & { large?: boolean }) {
	return (
		<>
			<span
				data-slot="item-title"
				className={cn(
					'[overflow-wrap:break-word]',
					hyphenated(chore.title),
					large ? POSTER_TITLE : 'line-clamp-2 text-body font-semibold',
				)}
				style={
					large
						? ({
								'--size': chore.title.length > 20 ? '1.375rem' : '1.75rem',
								'--fit': titleFit(chore.title, 53),
							} as CSSProperties)
						: undefined
				}
			>
				{chore.title}
			</span>
			<span className="min-w-0 text-meta text-muted-foreground [overflow-wrap:break-word]">
				{children}
			</span>
		</>
	);
}

/** A chore as a row: its thing with the face of whoever has it, the words, and the action on the right. */
export function LineFace({
	chore,
	person,
	pushed,
	onOpen,
	action,
	children,
}: FaceProps & { action?: ReactNode }) {
	return (
		<>
			<button
				type="button"
				aria-haspopup="dialog"
				onClick={(event) => onOpen(chore.id, event.currentTarget.querySelector('img'))}
				className={cn(
					'flex min-h-14 min-w-[min(4.5rem+11ch,100%)] flex-1 items-center gap-3 rounded-2xl text-left',
					PRESS,
				)}
			>
				<PersonThing
					things={[choreThing(chore.title)]}
					name={person ?? undefined}
					className={cn(PUSH, pushed && 'motion-safe:scale-110 motion-safe:-rotate-6')}
				/>
				<span className="flex min-w-0 flex-1 flex-col gap-0.5 py-1.5">
					<FaceText chore={chore}>{children}</FaceText>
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

/** The one chore that counts now, as a card with its photo; yellow the moment it is done. */
export function PosterFace({
	chore,
	pushed,
	onOpen,
	action,
	children,
}: Omit<FaceProps, 'person'> & { action: ReactNode }) {
	const thing = choreThing(chore.title);
	return (
		<div
			className={cn(
				'@container relative w-full min-w-0 overflow-hidden rounded-3xl transition-colors duration-200',
				pushed ? 'bg-yellow text-on-yellow' : 'bg-secondary',
			)}
		>
			<button
				type="button"
				aria-haspopup="dialog"
				onClick={(event) => onOpen(chore.id, event.currentTarget.querySelector('img'))}
				className={cn(
					'flex min-h-38 w-full rounded-3xl p-[min(1.25rem,7cqw)] pb-18 text-left',
					PRESS,
				)}
			>
				{/* Ends where the photo begins: words on a white machine would be unreadable at night. */}
				<span className="relative z-1 flex w-[55cqw] min-w-0 flex-col gap-0.5 @max-[14rem]:w-full">
					<FaceText chore={chore} large>
						{children}
					</FaceText>
				</span>
				{/* Safe centring: a wide thing runs off the right edge instead of under the title. */}
				<span
					aria-hidden
					className="absolute inset-y-0 right-0 flex w-[44%] items-center justify-center-safe motion-safe:animate-in motion-safe:zoom-in-75 motion-safe:duration-300 @max-[14rem]:hidden"
				>
					<ThingPhoto
						thing={thing}
						box={140}
						className={cn(
							'thing-shadow',
							PUSH,
							pushed && 'motion-safe:scale-110 motion-safe:-rotate-6',
						)}
					/>
				</span>
			</button>
			<span
				data-slot="item-actions"
				className="absolute inset-x-[min(1.25rem,7cqw)] bottom-4 z-1 flex w-fit @max-[10rem]:**:[svg]:hidden"
			>
				{action}
			</span>
		</div>
	);
}
