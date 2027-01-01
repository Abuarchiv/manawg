import { useLocale, useTranslations } from 'next-intl';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerFooter } from '@/components/ui/drawer';
import { Spinner } from '@/components/ui/spinner';
import { ThingTile } from '@/components/ui/thing';
import { SheetBar } from '@/components/wg/SheetBar';
import { useWg } from '@/components/wg/WgContextProvider';
import { capitalised } from '@/features/chores/components/chore-cadence';
import { formatDay } from '@/features/chores/components/chore-dates';
import type { ChoresPageState } from '@/features/chores/hooks/use-chores-page';
import type { Locale } from '@/shared/i18n/locale';
import { choreThing } from '@/shared/things';

/**
 * One line while chores have been lying for a while; the sheet behind it shows the new dates
 * before anything moves.
 */
export function RestartPlan({
	restart,
	nameOf,
}: {
	restart: ChoresPageState['restart'];
	nameOf: (memberId: string) => string;
}) {
	const { wg } = useWg();
	const t = useTranslations('chores.restart');
	const tFinished = useTranslations('chores.finished');
	const locale = useLocale() as Locale;
	const day = (dueAt: string) =>
		capitalised(
			formatDay(dueAt, locale, wg.timeZone, { weekday: 'short', day: 'numeric', month: 'short' }),
		);
	const { count, shown, busy, error } = restart;
	return (
		<>
			{count > 0 && (
				<div className="flex min-w-0 items-center justify-between gap-3">
					<p className="min-w-0 text-meta text-balance text-muted-foreground">
						{t('lying', { count })}
					</p>
					<Button
						type="button"
						variant="secondary"
						size="sm"
						className="shrink-0"
						onClick={restart.start}
					>
						{t('action')}
					</Button>
				</div>
			)}
			<Drawer open={restart.open} onOpenChange={(open) => !open && restart.close()}>
				<DrawerContent>
					<SheetBar title={t('action')} />
					<div className="flex min-h-0 flex-col gap-3 overflow-y-auto overscroll-contain mask-b-from-[calc(100%-1rem)] px-5 pb-4">
						<p className="text-meta text-pretty text-muted-foreground">{t('explain')}</p>
						<ul className="flex flex-col">
							{shown.map(({ chore, nextDueAt }) => (
								<li key={chore.id} className="flex min-h-13 items-center gap-3 py-1.5">
									<ThingTile thing={choreThing(chore.title, locale)} size={40} />
									<span className="flex min-w-0 flex-1 flex-col">
										<span className="text-body font-semibold [overflow-wrap:anywhere]">
											{chore.title}
										</span>
										<span className="text-meta text-muted-foreground [overflow-wrap:anywhere]">
											{chore.assignedMemberId
												? t('row', { day: day(nextDueAt), name: nameOf(chore.assignedMemberId) })
												: tFinished('nextFree', { day: day(nextDueAt) })}
										</span>
									</span>
								</li>
							))}
						</ul>
					</div>
					<DrawerFooter className="gap-3 px-[min(1.25rem,5vw)] pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
						{error && (
							<Alert variant="destructive">
								<AlertDescription>{error}</AlertDescription>
							</Alert>
						)}
						<Button
							size="lg"
							className="px-[min(1.5rem,5vw)]"
							// aria-disabled instead of disabled: the button keeps focus while the request runs.
							aria-disabled={busy}
							onClick={() => void restart.confirm()}
						>
							{busy && <Spinner data-icon="inline-start" aria-hidden />}
							{t('confirm')}
						</Button>
					</DrawerFooter>
				</DrawerContent>
			</Drawer>
		</>
	);
}
