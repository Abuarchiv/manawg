'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { OpenRow } from '@/components/wg/Fold';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SheetBar } from '@/components/wg/SheetBar';
import { useWg } from '@/components/wg/WgContextProvider';
import type { ChoreFairness } from '@/features/chores/chore-fairness';
import { formatDay } from '@/features/chores/components/chore-dates';
import type { Locale } from '@/shared/i18n/locale';
import type { MemberRef } from '@/shared/lib/member-types';

interface MonthProps {
	members: MemberRef[];
	completions: Record<string, number>;
	currentMemberId: string;
}

const useMonth = () =>
	formatDay(new Date().toISOString(), useLocale() as Locale, useWg().wg.timeZone, {
		month: 'long',
	});

/** How many chores the flat did this month; a tap shows who, and how they are shared out. */
export function FairnessRow({
	completions,
	onOpen,
}: Pick<MonthProps, 'completions'> & { onOpen: () => void }) {
	const t = useTranslations('chores.fairness');
	const month = useMonth();
	const done = Object.values(completions).reduce((sum, count) => sum + count, 0);
	return (
		<OpenRow
			title={t('title')}
			aside={
				<>
					{t('doneIn', { month })} <b className="font-semibold text-foreground">{done}</b>
				</>
			}
			onOpen={onOpen}
		/>
	);
}

/** Who did how much and whom the next new chore suits best. */
export function FairnessSheet({
	open,
	onClose,
	fairness,
	suggested,
	members,
	completions,
	currentMemberId,
}: MonthProps & {
	open: boolean;
	onClose: () => void;
	fairness: ChoreFairness;
	/** Whom the form for a new chore proposes. */
	suggested: ChoreFairness['suggestedAssignee'];
}) {
	const t = useTranslations('chores.fairness');
	const tRow = useTranslations('chores.row');
	const month = useMonth();
	return (
		<Drawer
			open={open}
			onOpenChange={(next) => {
				if (!next) onClose();
			}}
		>
			<DrawerContent>
				<SheetBar title={t('title')} />
				<div className="flex min-h-0 flex-col gap-6 overflow-y-auto overscroll-contain px-5 pt-1 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
					<section aria-labelledby="fairness-done" className="flex flex-col gap-1">
						<h3 id="fairness-done">{t('doneIn', { month })}</h3>
						<ul className="flex flex-col">
							{members.map((member) => {
								const row = fairness.rows.find((entry) => entry.id === member.id);
								return (
									<li key={member.id} className="flex min-h-13 min-w-0 items-center gap-3">
										<MemberAvatar name={member.name} size={40} />
										<span className="flex min-w-0 flex-1 flex-col">
											<span className="text-body font-semibold [overflow-wrap:anywhere]">
												{member.id === currentMemberId ? tRow('you') : member.name}
											</span>
											<span className="text-meta text-muted-foreground">
												{row &&
													t('current', { count: row.assignedCount, away: String(!row.available) })}
											</span>
										</span>
										<span className="text-lg font-semibold">{completions[member.id] ?? 0}</span>
									</li>
								);
							})}
						</ul>
					</section>
					<div className="flex items-center gap-3">
						{suggested && <MemberAvatar name={suggested.name} size={40} />}
						<p className="flex min-w-0 flex-1 flex-col gap-0.5">
							{suggested && (
								<span className="text-body font-semibold text-balance">
									{t('bestFor', {
										who: suggested.id === currentMemberId ? 'self' : 'other',
										name: suggested.name,
									})}
								</span>
							)}
							<span className="text-meta text-pretty text-muted-foreground">{t('how')}</span>
						</p>
					</div>
				</div>
			</DrawerContent>
		</Drawer>
	);
}
