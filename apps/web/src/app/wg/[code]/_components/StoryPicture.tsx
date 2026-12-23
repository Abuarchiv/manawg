import { useLocale, useTranslations } from 'next-intl';
import type { CSSProperties, ReactNode } from 'react';
import { BasketIcon, CheckIcon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
import type { Story } from '@/composition/stories';
import { formatEuroCents } from '@/core/utils/money';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { fitThing, type Thing } from '@/shared/things';
import { MarkedTimes } from './MarkedTimes';
import { longestWord, storyThings, THINGS_SHOWN } from './story-things';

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
/** Two things alone fill the room from corner to corner. */
const PAIR: readonly Place[] = [
	[255, '1%', '2%', -7],
	[245, '34%', '38%', 8],
];

const turned = (turn: number, delay = 0) =>
	({ '--turn': `${turn}deg`, animationDelay: `${delay}ms` }) as CSSProperties;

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
			<span className="motion-safe:animate-story-check flex size-[32px] shrink-0 items-center justify-center rounded-full bg-[#17181a] text-white">
				{icon}
			</span>
			{children}
		</p>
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

/** One story as a poster: the colour of its area, what happened in large type and one huge photo. */
export function StoryPicture({ story }: { story: Story }) {
	const t = useTranslations('home.stories');
	const locale = useLocale() as Locale;
	const { kind, subjects } = story;
	const things = storyThings(story).slice(0, THINGS_SHOWN);
	const [first] = things;
	const title = subjects.join(', ');
	const amount =
		kind === 'expense' &&
		formatEuroCents(story.amountCents ?? 0, story.currency ?? 'EUR', { locale });

	const single = things.length === 1;
	const cover = kind === 'shopping' && single;
	return (
		<div className="flex min-h-0 flex-1 flex-col pt-[clamp(8px,6cqh,40px)]">
			<div
				className={cn(
					'relative flex shrink-0 flex-col gap-[12px] px-[20px]',
					cover && 'items-center text-center',
				)}
			>
				{kind !== 'announcement' && (
					<Label
						icon={
							kind !== 'shopping' ? (
								<CheckIcon className="size-[20px]" strokeWidth={3} aria-hidden />
							) : (
								<BasketIcon className="size-[18px]" aria-hidden />
							)
						}
					>
						{t(`kind.${kind}`)}
					</Label>
				)}
				<p
					className={cn(
						// The padding keeps a "g" whole and still hides the line after the last one.
						'line-clamp-6 pb-[0.08em] leading-[0.95] font-extrabold tracking-[-0.045em] [overflow-wrap:anywhere]',
						// The thing covers the lower edge of the word, like on a magazine cover.
						cover && '-mb-[0.36em]',
					)}
					style={wordSize(title, cover ? 11 : 4.5)}
				>
					{kind === 'announcement' ? <MarkedTimes>{title}</MarkedTimes> : title}
				</p>
				{amount && (
					<p
						className="leading-none font-semibold tracking-[-0.045em] whitespace-nowrap"
						style={{ fontSize: `min(3.5rem, 15cqh, ${Math.round(140 / amount.length)}cqw)` }}
					>
						{amount}
					</p>
				)}
			</div>
			<div
				aria-hidden
				className={cn(
					'relative flex min-h-0 flex-1 justify-center [container-type:size]',
					cover ? 'items-start' : 'items-center',
				)}
			>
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
