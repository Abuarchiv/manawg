import { useLocale } from 'next-intl';
import type { CSSProperties } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import type { Story } from '@/composition/stories';
import { formatEuroCents } from '@/core/utils/money';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';
import { storyThings } from './story-things';

// The post is asked for its width below 14rem, everything inside a picture, which is 0.5rem wider
// between its edges, below 14.5rem: both mean enlarged text.
export const ground =
	'@container relative isolate flex w-full overflow-hidden before:absolute before:inset-0 before:-z-1 before:bg-[radial-gradient(ellipse_at_70%_20%,rgb(255_255_255/0.35),transparent_65%)] dark:before:opacity-20';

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
		<span aria-hidden className={cn(ground, 'h-48 bg-post-shopping')}>
			<span className="story-cloth dark:brightness-75" />
			{things.slice(0, TABLE.length).map((thing, index) => {
				const [left, top, turn, box] = TABLE[index] ?? ['0', '0', 0, 0];
				return (
					<span
						key={thing}
						className="absolute"
						style={{ left, top, transform: `rotate(${turn}deg)` }}
					>
						<ThingPhoto thing={thing} box={box} className="thing-shadow" />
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
		<span className={cn(ground, 'min-h-51 items-center bg-post-expense px-[16px] py-6')}>
			<span
				className={cn(
					'story-receipt relative z-1 flex -rotate-5 flex-col gap-3 px-[20px] py-6 [--amount:82] @max-[14.5rem]:[--amount:125] text-[#17181a] dark:brightness-90',
					thing ? 'w-[58%] @max-[14.5rem]:w-full' : 'w-[78%] @max-[14.5rem]:w-full',
				)}
			>
				<span className="line-clamp-2 text-body leading-tight font-semibold break-words hyphens-auto">
					{story.subjects.join(', ')}
				</span>
				<span
					className="border-t border-dashed border-[#17181a]/35 pt-3 leading-none font-extrabold tracking-[-0.045em] whitespace-nowrap"
					style={{ fontSize: `min(2.75rem, calc(var(--amount) / ${amount.length} * 1cqw))` }}
				>
					{amount}
				</span>
			</span>
			{thing && (
				<span
					aria-hidden
					className="absolute top-1/2 -right-4 -translate-y-1/2 rotate-4 @max-[14.5rem]:hidden"
				>
					<ThingPhoto thing={thing} box={206} className="thing-shadow" />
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
