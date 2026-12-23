import { useLocale } from 'next-intl';
import type { CSSProperties } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import type { Story } from '@/composition/stories';
import { formatEuroCents } from '@/core/utils/money';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';
import { MarkedTimes } from './MarkedTimes';
import { storyThings } from './story-things';

const shadow = 'drop-shadow-[0_0.75rem_0.75rem_rgb(0_0_0/0.22)]';
const ground =
	'@container relative isolate flex w-full overflow-hidden before:absolute before:inset-0 before:-z-1 before:bg-[radial-gradient(ellipse_at_70%_20%,rgb(255_255_255/0.35),transparent_65%)] dark:before:opacity-20';

/** A post on its slip of paper; the thing it is about lies next to it, or below a long text. */
export function NotePicture({ story }: { story: Story }) {
	const text = story.subjects.join(', ');
	const [thing] = storyThings(story);
	const long = text.length > 88;
	return (
		<span
			className={cn(
				ground,
				'bg-[#ffb3c9] px-4 pt-8 pb-6 dark:bg-[#492837]',
				long ? 'flex-col' : 'min-h-45 items-center',
			)}
		>
			<span
				className={cn(
					'story-note relative z-1 block -rotate-3 px-5 pt-6 pb-5 text-[1.125rem] font-bold break-words text-[#17181a] shadow-float dark:brightness-90',
					thing && !long ? 'w-[64%]' : 'w-full',
				)}
			>
				<MarkedTimes>{text}</MarkedTimes>
			</span>
			{thing && (
				<span
					aria-hidden
					className={cn(
						long ? '-mt-5 -mr-2 self-end' : 'absolute top-1/2 right-1 -translate-y-1/2',
					)}
				>
					<ThingPhoto thing={thing} box={long ? 150 : 152} className={cn('rotate-6', shadow)} />
				</span>
			)}
		</span>
	);
}

/** Left, top, turn and size of up to four things on the cloth. */
const TABLE: ReadonlyArray<readonly [left: string, top: string, turn: number, box: number]> = [
	['3%', '6%', -7, 176],
	['50%', '26%', 8, 158],
	['32%', '44%', -4, 116],
	['74%', '2%', 14, 104],
];

/** What was bought, spread out on the checked cloth. */
export function ClothPicture({ things }: { things: Thing[] }) {
	return (
		<span aria-hidden className={cn(ground, 'h-48 bg-[#f4611b] dark:bg-[#7c2d0e]')}>
			<span className="story-cloth dark:brightness-75" />
			{things.slice(0, TABLE.length).map((thing, index) => {
				const [left, top, turn, box] = TABLE[index] ?? ['0', '0', 0, 0];
				return (
					<span
						key={thing}
						className="absolute"
						style={{ left, top, transform: `rotate(${turn}deg)` }}
					>
						<ThingPhoto thing={thing} box={box} className={shadow} />
					</span>
				);
			})}
		</span>
	);
}

/** The amount on a till receipt, next to what was paid for. */
export function ReceiptPicture({ story }: { story: Story }) {
	const locale = useLocale() as Locale;
	const [thing] = storyThings(story);
	const amount = formatEuroCents(story.amountCents ?? 0, story.currency ?? 'EUR', { locale });
	return (
		<span className={cn(ground, 'h-51 items-center bg-[#ffd32b] px-4 dark:bg-[#54400c]')}>
			<span
				className={cn(
					'story-receipt relative z-1 flex -rotate-5 flex-col gap-3 px-5 py-6 text-[#17181a] dark:brightness-90',
					thing ? 'w-[58%]' : 'w-[78%]',
				)}
			>
				<span className="line-clamp-2 text-body leading-tight font-semibold break-words">
					{story.subjects.join(', ')}
				</span>
				<span
					className="border-t border-dashed border-[#17181a]/35 pt-3 leading-none font-extrabold tracking-[-0.045em] whitespace-nowrap"
					style={{ fontSize: `min(2.75rem, ${Math.round(82 / amount.length)}cqw)` }}
				>
					{amount}
				</span>
			</span>
			{thing && (
				<span aria-hidden className="absolute top-1/2 -right-4 -translate-y-1/2 rotate-4">
					<ThingPhoto thing={thing} box={206} className={shadow} />
				</span>
			)}
		</span>
	);
}

/** Large, but never so large that the longest word has to break. */
export function titleSize(title: string, most: number, share: number): CSSProperties {
	const longest = Math.max(...title.split(/[\s-]+/).map((word) => word.length));
	return { fontSize: `max(1.0625rem, min(${most}rem, ${Math.round(share / longest)}cqw))` };
}
