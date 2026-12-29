import { useLocale, useTranslations } from 'next-intl';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DrawerFooter } from '@/components/ui/drawer';
import { Spinner } from '@/components/ui/spinner';
import { ThingTile } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SheetBar } from '@/components/wg/SheetBar';
import { useWg } from '@/components/wg/WgContextProvider';
import { shortDay } from '@/features/chores/components/chore-dates';
import type { ChoresPageState } from '@/features/chores/hooks/use-chores-page';
import type { Locale } from '@/shared/i18n/locale';
import { choreThing } from '@/shared/things';

/** Which chores fall into the own absence and who would take them; nothing moves without a tap. */
export function HandoverStep({ handover }: { handover: ChoresPageState['absences']['handover'] }) {
	const { wg } = useWg();
	const t = useTranslations('chores.handover');
	const locale = useLocale() as Locale;
	const { offer, busy, error } = handover;
	if (!offer) return null;
	return (
		<>
			<SheetBar title={t('title')} />
			<div className="flex min-h-0 flex-col gap-3 overflow-y-auto overscroll-contain px-5 pb-4">
				<p className="text-meta text-pretty text-muted-foreground">
					{t('body', { count: offer.rows.length })}
				</p>
				<ul className="flex flex-col">
					{offer.rows.map((row) => (
						<li key={row.choreId} className="flex min-h-13 items-center gap-3 py-1.5">
							<ThingTile thing={choreThing(row.title, locale)} size={40} />
							<span className="flex min-w-0 flex-1 flex-col">
								<span className="text-body font-semibold [overflow-wrap:anywhere]">
									{row.title}
								</span>
								<span className="text-meta text-muted-foreground [overflow-wrap:anywhere]">
									{t('row', { name: row.name, day: shortDay(row.nextDueAt, locale, wg.timeZone) })}
								</span>
							</span>
							<MemberAvatar name={row.name} size={32} />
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
					onClick={() => void handover.confirm()}
				>
					{busy && <Spinner data-icon="inline-start" aria-hidden />}
					{t('confirm')}
				</Button>
				<Button
					variant="secondary"
					size="lg"
					className="px-[min(1.5rem,5vw)]"
					disabled={busy}
					onClick={handover.dismiss}
				>
					{t('keep')}
				</Button>
			</DrawerFooter>
		</>
	);
}
