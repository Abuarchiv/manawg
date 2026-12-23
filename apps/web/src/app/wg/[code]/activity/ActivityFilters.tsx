import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerTrigger } from '@/components/ui/drawer';
import { CloseIcon, FilterIcon, SearchIcon } from '@/components/ui/icons';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SheetBar } from '@/components/wg/SheetBar';
import { cn } from '@/shared/lib/cn';
import { haptic } from '@/shared/lib/haptics';
import type { Thing } from '@/shared/things';
import type { AreaFilter } from './feed-areas';

/** Every area with the colour its posts have in the feed. */
const AREAS: ReadonlyArray<readonly [area: AreaFilter, thing: Thing, ground: string]> = [
	['chores', 'spray', 'bg-post-chore'],
	['shopping', 'tote', 'bg-post-shopping'],
	['supplies', 'pasta', 'bg-post-shopping'],
	['expenses', 'receipt', 'bg-post-expense'],
	['recurring', 'router', 'bg-post-expense'],
	['calendar', 'cake', 'bg-background'],
	['pinboard', 'mailbox', 'bg-post-note'],
	['absences', 'suitcase', 'bg-background'],
	['flat', 'keys', 'bg-background'],
];

export const FILTER_BUTTON_ID = 'activity-filter';

const CHIP =
	'flex min-h-11 max-w-full items-center gap-2 rounded-full text-sm font-semibold outline-none transition-[background-color,color,transform] duration-200 focus-visible:ring-3 focus-visible:ring-ring motion-safe:active:scale-[0.96]';

/** A chosen filter below the search; a tap takes it away. */
function ActiveFilter({
	name,
	face = false,
	onRemove,
}: {
	name: string;
	face?: boolean;
	onRemove: () => void;
}) {
	const t = useTranslations('activity.page');
	return (
		<button
			type="button"
			aria-label={t('removeFilter', { name })}
			onClick={() => {
				haptic('selection');
				onRemove();
				// The chip is gone with the filter; the keyboard goes on where filters are chosen.
				document.getElementById(FILTER_BUTTON_ID)?.focus({ preventScroll: true });
			}}
			className={cn(CHIP, 'gap-1.5 bg-secondary pr-2.5', face ? 'pl-1' : 'pl-3.5')}
		>
			{face && <MemberAvatar name={name} size={36} />}
			<span className="min-w-0 text-left hyphens-auto [overflow-wrap:anywhere]">{name}</span>
			<CloseIcon aria-hidden className="size-4 shrink-0" />
		</button>
	);
}

/** One row with search and the way to the filters; what is chosen there stays in sight below. */
export function ActivityFilters({
	people,
	who,
	onWho,
	area,
	onArea,
	query,
	onQuery,
	count,
	active,
}: {
	people: ReadonlyArray<{ id: string; name: string }>;
	who: string | null;
	onWho: (id: string | null) => void;
	area: AreaFilter | null;
	onArea: (area: AreaFilter | null) => void;
	query: string;
	onQuery: (query: string) => void;
	/** Entries that fit the choice. */
	count: number;
	/** Something is chosen or typed. */
	active: boolean;
}) {
	const t = useTranslations('activity.page');
	const [open, setOpen] = useState(false);
	const sheet = useRef<HTMLDivElement>(null);
	const chosen = people.find((person) => person.id === who);
	const section = '@container min-w-0 [&>legend]:mb-3 [&>legend]:text-xl [&>legend]:font-bold';

	function choose(change: () => void) {
		haptic('selection');
		change();
	}

	return (
		<div>
			<div className="flex flex-wrap gap-2.5">
				<InputGroup className="h-12 w-auto min-w-[min(100%,9rem)] flex-1 rounded-full border-0 bg-secondary">
					<InputGroupAddon align="inline-start">
						<SearchIcon className="size-5" aria-hidden />
					</InputGroupAddon>
					<InputGroupInput
						type="search"
						value={query}
						onChange={(event) => onQuery(event.currentTarget.value)}
						placeholder={t('searchPlaceholder')}
						aria-label={t('searchLabel')}
						className="min-h-11 bg-transparent pr-1 pl-3 text-base"
					/>
				</InputGroup>
				<Drawer open={open} onOpenChange={setOpen}>
					<DrawerTrigger
						render={
							<Button id={FILTER_BUTTON_ID} variant="secondary" className="min-h-12 px-4.5" />
						}
					>
						<FilterIcon aria-hidden />
						{t('filter')}
					</DrawerTrigger>
					<DrawerContent ref={sheet} initialFocus={sheet}>
						<SheetBar title={t('filter')} />
						<div className="@container flex min-h-0 flex-1 flex-col gap-7 overflow-y-auto overscroll-contain px-5 pt-1">
							{people.length > 1 && (
								<fieldset className={section}>
									<legend>{t('who')}</legend>
									<div className="-mx-1.5 flex flex-wrap gap-y-3">
										{people.map((person) => (
											<button
												key={person.id}
												type="button"
												aria-pressed={person.id === who}
												onClick={() => choose(() => onWho(person.id === who ? null : person.id))}
												className="group flex w-1/4 min-w-[4rem] flex-col items-center gap-2 rounded-2xl pt-1 outline-none transition-transform duration-200 focus-visible:ring-3 focus-visible:ring-ring motion-safe:active:scale-[0.94]"
											>
												<MemberAvatar
													name={person.name}
													size={58}
													className="outline-3 outline-transparent outline-offset-2 transition-[outline-color] duration-200 group-aria-pressed:outline-foreground"
												/>
												<span className="w-full truncate px-1 text-center text-sm font-semibold">
													{person.name}
												</span>
											</button>
										))}
									</div>
								</fieldset>
							)}
							<fieldset className={section}>
								<legend>{t('scope')}</legend>
								<div className="flex flex-wrap gap-2">
									{AREAS.map(([option, thing, ground]) => (
										<button
											key={option}
											type="button"
											aria-pressed={option === area}
											onClick={() => choose(() => onArea(option === area ? null : option))}
											className={cn(
												CHIP,
												'bg-secondary p-0.5 pr-3 aria-pressed:bg-foreground aria-pressed:text-background @max-[12rem]:px-3',
											)}
										>
											<span
												aria-hidden
												className={cn(
													'flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full @max-[12rem]:hidden',
													ground,
												)}
											>
												<ThingPhoto thing={thing} box={35} />
											</span>
											<span className="min-w-0 text-left hyphens-auto [overflow-wrap:anywhere]">
												{t(`areas.${option}`)}
											</span>
										</button>
									))}
								</div>
							</fieldset>
							{/* Large text needs the whole sheet for the choices, so the buttons come after them. */}
							<div className="sticky bottom-0 -mx-5 -mt-2 flex flex-wrap gap-2 bg-popover px-5 pt-2 pb-5 @max-[15rem]:static">
								{(chosen || area) && (
									<Button
										variant="secondary"
										size="lg"
										className="grow px-5 text-body hyphens-auto"
										onClick={() =>
											choose(() => {
												onWho(null);
												onArea(null);
												sheet.current?.focus();
											})
										}
									>
										{t('reset')}
									</Button>
								)}
								<Button
									size="lg"
									className="grow-[2] px-4 text-body"
									onClick={() => setOpen(false)}
								>
									{t('showResults', { count })}
								</Button>
							</div>
						</div>
					</DrawerContent>
				</Drawer>
			</div>
			<div className={cn('flex flex-wrap items-center gap-2', active && 'mt-3')}>
				{chosen && <ActiveFilter face name={chosen.name} onRemove={() => onWho(null)} />}
				{area && <ActiveFilter name={t(`areas.${area}`)} onRemove={() => onArea(null)} />}
				{/* Always mounted so screen readers announce every change of the result count. */}
				<output
					aria-live="polite"
					className={cn(
						'ml-auto text-meta text-muted-foreground',
						(!active || count === 0) && 'sr-only',
					)}
				>
					{t('visibleCount', { count })}
				</output>
			</div>
		</div>
	);
}
