import { useTranslations } from 'next-intl';
import { ThingPhoto } from '@/components/ui/thing';
import type { Thing } from '@/shared/things';
import type { AnnouncementKind } from './announcement-types';

/** What people put on a board first, each with a picture of what it could be about. */
const STARTS = [
	{ kind: 'question', thing: 'books' },
	{ kind: 'request', thing: 'drill' },
	{ kind: 'info', thing: 'keys' },
] as const satisfies ReadonlyArray<{ kind: AnnouncementKind; thing: Thing }>;

/** Nothing on the board: a loud card in place of the pinned post, and three ways to begin. */
export function AnnouncementEmpty({
	thing,
	title,
	hint,
	onStart,
}: {
	thing: Thing;
	title: string;
	hint: string;
	onStart: (kind: AnnouncementKind) => void;
}) {
	const t = useTranslations('pinboard.start');
	return (
		<div className="@container flex flex-col gap-2">
			<div className="relative flex min-h-56 flex-col justify-end gap-2 overflow-hidden rounded-3xl bg-yellow bg-[radial-gradient(ellipse_at_92%_0%,#ffe993,transparent_62%)] p-5 text-on-yellow">
				<ThingPhoto
					thing={thing}
					box={196}
					className="thing-shadow absolute -top-3 -right-4 [--turn:9deg] rotate-(--turn) motion-safe:animate-story-thing @max-[14rem]:hidden"
				/>
				<h2 className="relative max-w-[9ch] text-[length:clamp(1.5rem,10cqw,2.25rem)] leading-[1.05] font-extrabold tracking-[-0.04em] text-balance">
					{title}
				</h2>
				<p className="relative max-w-[24ch] text-body font-medium text-pretty">{hint}</p>
			</div>
			<ul className="-mx-4">
				{STARTS.map((start) => (
					<li key={start.kind} className="border-t border-border first:border-t-0">
						<button
							type="button"
							onClick={() => onStart(start.kind)}
							className="flex min-h-24 w-full items-center gap-4 overflow-hidden px-4 py-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset active:bg-foreground/5 motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]"
						>
							<span aria-hidden className="flex w-20 shrink-0 justify-center @max-[14rem]:hidden">
								<ThingPhoto thing={start.thing} box={84} className="thing-shadow" />
							</span>
							<span className="flex min-w-0 flex-1 flex-col gap-0.5">
								<span className="text-xl leading-tight font-bold">{t(`${start.kind}.title`)}</span>
								<span className="text-sm text-pretty text-muted-foreground">
									{t(`${start.kind}.example`)}
								</span>
							</span>
						</button>
					</li>
				))}
			</ul>
		</div>
	);
}
