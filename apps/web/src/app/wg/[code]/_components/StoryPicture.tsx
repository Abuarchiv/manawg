import { Check, ShoppingBag } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { CSSProperties, ReactNode } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import type { Story } from '@/composition/stories';
import { formatEuroCents } from '@/core/utils/money';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';
import { MarkedTimes } from './MarkedTimes';
import { storyThings } from './story-things';

/** Places for up to five things of one shopping trip: size in px, then left, top and turn. */
const PILE: ReadonlyArray<readonly [size: number, left: string, top: string, turn: number]> = [
	[250, '2%', '0%', -8],
	[215, '48%', '4%', 9],
	[200, '26%', '42%', -3],
	[165, '-6%', '52%', 12],
	[165, '64%', '50%', -12],
];

const turned = (turn: number, delay = 0) =>
	({ '--turn': `${turn}deg`, animationDelay: `${delay}ms` }) as CSSProperties;

/** Words as large as their longest one allows on the narrowest phone. */
function wordSize(text: string, most: number): CSSProperties {
	const longest = Math.max(...text.split(/\s+/).map((word) => word.length));
	const byLength = text.length > 60 ? 2 : text.length > 32 ? 2.75 : most;
	return { fontSize: `min(${byLength}rem, ${Math.round(150 / Math.max(longest, 4))}vw, 11rem)` };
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

function BigThing({ thing, box, turn = 0 }: { thing: Thing; box: number; turn?: number }) {
	return (
		<ThingPhoto
			thing={thing}
			box={box}
			className="motion-safe:animate-story-thing drop-shadow-[0_1.5rem_1.5rem_rgb(0_0_0/0.22)]"
			// Whole things: the spout of the can and the handles of the bag stay in the picture.
			style={{ ...turned(turn), maxWidth: '84%', maxHeight: '88%' }}
		/>
	);
}

function Post({ text, thing }: { text: string; thing: Thing | undefined }) {
	return (
		<div className="flex flex-1 flex-col justify-center px-4">
			<p
				className="story-note motion-safe:animate-story-thing relative w-full px-7 pt-12 pb-10 font-bold break-words text-[#17181a] shadow-float"
				style={{ ...turned(-3), ...wordSize(text, 3) }}
			>
				<MarkedTimes>{text}</MarkedTimes>
			</p>
			{thing && (
				<div aria-hidden className="-mt-4 mr-2 self-end">
					<BigThing thing={thing} box={220} turn={8} />
				</div>
			)}
		</div>
	);
}

/** One story as a poster: every kind has its own ground, its own paper and one huge photo. */
export function StoryPicture({ story }: { story: Story }) {
	const t = useTranslations('home.stories');
	const locale = useLocale() as Locale;
	const { kind, subjects } = story;
	const things = storyThings(story).slice(0, PILE.length);
	const [first] = things;
	const title = subjects.join(', ');

	if (kind === 'announcement') return <Post text={title} thing={first} />;

	if (kind === 'expense')
		return (
			<div className="flex flex-1 flex-col items-center justify-center px-3">
				<div aria-hidden className="-mb-10">
					{first && <BigThing thing={first} box={330} />}
				</div>
				<div
					className="story-receipt motion-safe:animate-story-thing relative w-full max-w-96 px-7 py-8 text-[#17181a]"
					style={turned(-3, 90)}
				>
					<p className="line-clamp-2 text-2xl font-bold break-words">{title}</p>
					<p className="mt-4 border-t border-dashed border-[#17181a]/30 pt-4 text-[clamp(3.25rem,17vw,4.75rem)] leading-none font-extrabold tracking-[-0.05em]">
						{formatEuroCents(story.amountCents ?? 0, story.currency ?? 'EUR', { locale })}
					</p>
					<p className="mt-4 flex items-center gap-2 font-semibold">
						<span className="motion-safe:animate-story-check flex size-6 items-center justify-center rounded-full bg-[#17784a] text-white">
							<Check className="size-4" strokeWidth={3} aria-hidden />
						</span>
						{t('kind.expense')}
					</p>
				</div>
			</div>
		);

	const single = things.length === 1;
	return (
		<div className="flex flex-1 flex-col pt-10">
			{kind === 'shopping' && <span aria-hidden className="story-cloth" />}
			<div
				className={cn(
					'relative flex flex-col gap-3 px-5',
					kind === 'shopping' && single && 'items-center text-center',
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
					className="line-clamp-4 pb-[0.14em] leading-[0.92] font-extrabold tracking-[-0.045em] [overflow-wrap:anywhere]"
					style={wordSize(title, kind === 'shopping' && single ? 11 : 4.5)}
				>
					{title}
				</p>
			</div>
			<div
				aria-hidden
				className={cn(
					'relative min-h-0 flex-1',
					single && 'flex justify-center',
					// The thing covers the lower edge of the word, like on a magazine cover.
					single && (kind === 'shopping' ? '-mt-12 items-start' : 'items-center'),
				)}
			>
				{single && first ? (
					<BigThing
						thing={first}
						box={kind === 'shopping' ? 440 : 430}
						turn={kind === 'chore' ? -6 : 4}
					/>
				) : (
					things.map((thing, index) => {
						const [box, left, top, turn] = PILE[index] ?? [0, '0', '0', 0];
						return (
							<span
								key={thing}
								className="motion-safe:animate-story-thing absolute"
								style={{ ...turned(turn, index * 70), left, top }}
							>
								<ThingPhoto
									thing={thing}
									box={box}
									className="drop-shadow-[0_1.5rem_1.5rem_rgb(0_0_0/0.22)]"
								/>
							</span>
						);
					})
				)}
			</div>
		</div>
	);
}
