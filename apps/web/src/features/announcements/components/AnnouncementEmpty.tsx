import { useTranslations } from 'next-intl';
import { ThingTile } from '@/components/ui/thing';
import { QuietCard } from '@/components/wg/QuietCard';
import type { Thing } from '@/shared/things';
import type { AnnouncementKind } from './announcement-types';

/** What people put on a board first, each with a picture of what it could be about. */
const STARTS = [
	{ kind: 'question', thing: 'books' },
	{ kind: 'request', thing: 'drill' },
	{ kind: 'info', thing: 'keys' },
] as const satisfies ReadonlyArray<{ kind: AnnouncementKind; thing: Thing }>;

/** Nothing on the board: a quiet card in place of the pinned post, and three ways to begin. */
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
			<QuietCard thing={thing} title={title}>
				{hint}
			</QuietCard>
			<ul className="-mx-4">
				{STARTS.map((start) => (
					<li key={start.kind}>
						<button
							type="button"
							tabIndex={0}
							onClick={() => onStart(start.kind)}
							className="flex min-h-16 w-full items-center gap-3 px-4 py-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset active:bg-foreground/5 motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]"
						>
							<ThingTile thing={start.thing} size={48} className="@max-[14rem]:hidden" />
							<span className="flex min-w-0 flex-1 flex-col">
								<span className="text-body font-semibold">{t(`${start.kind}.title`)}</span>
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
