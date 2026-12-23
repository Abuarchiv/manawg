import { Check, ShoppingBag } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { CSSProperties, ReactNode } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import type { Story } from '@/composition/stories';
import { formatEuroCents } from '@/core/utils/money';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { fitThing, type Thing } from '@/shared/things';
import { MarkedTimes } from './MarkedTimes';
import { storyThings } from './story-things';

/**
 * All sizes here are shares of the room between the names above and the field below (cqw, cqh), so a
 * story fits the short window of a phone browser as well as the full screen of the installed app.
 */

type Place = readonly [size: number, left: string, top: string, turn: number];

/** Places for up to five things of one shopping trip: size at 390 × 390 px, then left, top and turn. */
const PILE: readonly Place[] = [
	[250, '2%', '0%', -8],
	[215, '45%', '4%', 9],
	[200, '26%', '42%', -3],
	[165, '-6%', '52%', 12],
	[165, '64%', '50%', -12],
];
/** Two things alone fill the cloth from corner to corner. */
const PAIR: readonly Place[] = [
	[255, '1%', '2%', -7],
	[245, '34%', '38%', 8],
];

const turned = (turn: number, delay = 0) =>
	({ '--turn': `${turn}deg`, animationDelay: `${delay}ms` }) as CSSProperties;

/** Letters on a slip of paper: the longer the text, the smaller, but always readable. */
const NOTE_SIZES: ReadonlyArray<readonly [upTo: number, rem: number, cqw: number, cqh: number]> = [
	[32, 3, 12, 11],
	[60, 2.5, 10, 8.5],
	[90, 2, 8.2, 7],
	[140, 1.625, 6.4, 5.5],
	[Number.POSITIVE_INFINITY, 1.375, 5.6, 4.4],
];

const longestWord = (text: string) =>
	Math.max(...text.split(/[\s-]+/).map((word) => word.length), 4);

function noteSize(text: string): CSSProperties {
	const [, rem, width, height] = NOTE_SIZES.find(([upTo]) => text.length <= upTo) ?? [
		0, 1.375, 5.6, 4.4,
	];
	const byWord = Math.round(140 / longestWord(text));
	return {
		fontSize: `max(1.125rem, min(${rem}rem, ${Math.min(width, byWord)}cqw, ${height}cqh))`,
	};
}

/** Words as large as their longest one allows on the narrowest phone. */
function wordSize(text: string, most: number): CSSProperties {
	const [rem, height] =
		text.length > 60
			? [2, 7.5]
			: text.length > 45
				? [2.25, 8.5]
				: text.length > 32
					? [2.75, 10]
					: [most, most > 5 ? 30 : 15];
	return {
		fontSize: `max(1.25rem, min(${rem}rem, ${height}cqh, ${Math.round(150 / longestWord(text))}cqw))`,
	};
}

function Label({ icon, children }: { icon: ReactNode; children: ReactNode }) {
	return (
		<p className="flex items-center gap-2 text-lg font-semibold">
			<span className="motion-safe:animate-story-check flex size-8 items-center justify-center rounded-full bg-[#17181a] text-white">
				{icon}
			</span>
			{children}
		</p>
	);
}

/** Takes the height that the words leave, and gets smaller before it covers any of them. */
function ShrinkingThing({
	thing,
	box,
	turn = 0,
	className,
}: {
	thing: Thing;
	box: number;
	turn?: number;
	className: string;
}) {
	const { width, height } = fitThing(thing, box);
	return (
		<div
			aria-hidden
			className={cn('flex min-h-0 shrink justify-center', className)}
			style={{ flexBasis: `min(${height}px, ${Math.round((height / width) * 82)}cqw)` }}
		>
			<ThingPhoto
				thing={thing}
				box={box}
				className="motion-safe:animate-story-thing thing-shadow"
				style={{ ...turned(turn), width: 'auto', height: '100%' }}
			/>
		</div>
	);
}

function Post({ text, thing }: { text: string; thing: Thing | undefined }) {
	return (
		// The room at the top is for the tape and for the corner that the turn lifts.
		<div className="flex min-h-0 flex-1 flex-col justify-center px-4 pt-10 pb-3">
			<p
				className="story-note motion-safe:animate-story-thing relative w-full shrink-0 px-7 pt-[clamp(1.75rem,8cqh,3rem)] pb-[clamp(1.25rem,6cqh,2.5rem)] font-bold break-words text-[#17181a] shadow-float"
				style={{ ...turned(-3), ...noteSize(text) }}
			>
				<MarkedTimes>{text}</MarkedTimes>
			</p>
			{thing && <ShrinkingThing thing={thing} box={300} turn={8} className="-mt-3 mr-2 self-end" />}
		</div>
	);
}

function Receipt({ story, thing }: { story: Story; thing: Thing | undefined }) {
	const t = useTranslations('home.stories');
	const locale = useLocale() as Locale;
	const amount = formatEuroCents(story.amountCents ?? 0, story.currency ?? 'EUR', { locale });
	return (
		<div className="flex min-h-0 flex-1 flex-col items-center justify-center px-3 pt-6 pb-3">
			{thing && (
				<ShrinkingThing thing={thing} box={330} className="-mb-[clamp(0.75rem,6cqh,2.5rem)]" />
			)}
			<div
				className="story-receipt motion-safe:animate-story-thing relative w-full max-w-96 shrink-0 px-7 py-[clamp(1.25rem,6cqh,2rem)] text-[#17181a]"
				style={turned(-3, 90)}
			>
				<p className="line-clamp-2 text-[clamp(1.125rem,5.5cqh,1.5rem)] leading-tight font-bold break-words hyphens-auto">
					{story.subjects.join(', ')}
				</p>
				<p
					className="mt-[clamp(0.5rem,3cqh,1rem)] border-t border-dashed border-[#17181a]/30 pt-[clamp(0.5rem,3cqh,1rem)] leading-none font-extrabold tracking-[-0.05em] whitespace-nowrap"
					style={{ fontSize: `min(4.75rem, 15cqh, ${Math.round(140 / amount.length)}cqw)` }}
				>
					{amount}
				</p>
				<p className="mt-[clamp(0.5rem,3cqh,1rem)] flex items-center gap-2 font-semibold">
					<span className="motion-safe:animate-story-check flex size-6 items-center justify-center rounded-full bg-[#17784a] text-white">
						<Check className="size-4" strokeWidth={3} aria-hidden />
					</span>
					{t('kind.expense')}
				</p>
			</div>
		</div>
	);
}

/** What was bought together, thrown on one heap. */
function Pile({ things }: { things: Thing[] }) {
	const places = things.length === 2 ? PAIR : PILE;
	return things.map((thing, index) => {
		const [size, left, top, turn] = places[index] ?? [0, '0', '0', 0];
		const { width } = fitThing(thing, size);
		return (
			<span
				key={thing}
				className="motion-safe:animate-story-thing absolute"
				style={{ ...turned(turn, index * 70), left, top }}
			>
				<ThingPhoto
					thing={thing}
					box={size}
					className="thing-shadow"
					style={{
						width: `${(width / 3.9).toFixed(1)}cqmin`,
						height: 'auto',
					}}
				/>
			</span>
		);
	});
}

/** One story as a poster: every kind has its own ground, its own paper and one huge photo. */
export function StoryPicture({ story }: { story: Story }) {
	const t = useTranslations('home.stories');
	const { kind, subjects } = story;
	const things = storyThings(story).slice(0, PILE.length);
	const [first] = things;
	const title = subjects.join(', ');

	if (kind === 'announcement') return <Post text={title} thing={first} />;
	if (kind === 'expense') return <Receipt story={story} thing={first} />;

	const single = things.length === 1;
	const cover = kind === 'shopping' && single;
	return (
		<div className="flex min-h-0 flex-1 flex-col pt-[clamp(1rem,6cqh,2.5rem)]">
			<div
				className={cn(
					'relative flex shrink-0 flex-col gap-3 px-5',
					cover && 'items-center text-center',
				)}
			>
				<Label
					icon={
						kind === 'chore' ? (
							<Check className="size-5" strokeWidth={3} aria-hidden />
						) : (
							<ShoppingBag className="size-4.5" aria-hidden />
						)
					}
				>
					{t(`kind.${kind}`)}
				</Label>
				<p
					className={cn(
						// The padding keeps a "g" whole and still hides the line after the last one.
						'line-clamp-4 pb-[0.08em] leading-[0.95] font-extrabold tracking-[-0.045em] [overflow-wrap:anywhere]',
						// The thing covers the lower edge of the word, like on a magazine cover.
						cover && '-mb-[0.36em]',
					)}
					style={wordSize(title, cover ? 11 : 4.5)}
				>
					{title}
				</p>
			</div>
			<div
				aria-hidden
				className={cn(
					'relative flex min-h-0 flex-1 justify-center [container-type:size]',
					cover ? 'items-start' : 'items-center',
				)}
			>
				{kind === 'shopping' && (
					// Begins below the words, however long they are, and runs out under the reply.
					<span
						aria-hidden
						className="story-cloth"
						style={{ inset: 'max(2.75rem, 22%) -20% -14rem' }}
					/>
				)}
				{single && first ? (
					<ThingPhoto
						thing={first}
						box={430}
						className={cn('motion-safe:animate-story-thing thing-shadow', cover && 'object-top')}
						// Whole things: the spout of the can and the handles of the bag stay in the picture.
						style={{ ...turned(kind === 'chore' ? -6 : 4), width: '82cqw', height: '85cqh' }}
					/>
				) : (
					<Pile things={things} />
				)}
			</div>
		</div>
	);
}
