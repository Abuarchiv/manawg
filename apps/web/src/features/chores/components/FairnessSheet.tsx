'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { MemberAvatar, memberTint } from '@/components/wg/MemberAvatar';
import { SheetBar } from '@/components/wg/SheetBar';
import type { ChoreFairness } from '@/features/chores/chore-fairness';
import { formatDay } from '@/features/chores/components/chore-dates';
import type { Locale } from '@/shared/i18n/locale';
import type { MemberRef } from '@/shared/lib/member-types';

/** The colour of the member's face, deep enough for a bar. */
const barColour = (name: string) => `oklch(from ${memberTint(name).backgroundColor} 0.66 0.17 h)`;

interface MonthProps {
	members: MemberRef[];
	completions: Record<string, number>;
	currentMemberId: string;
}

const useMonth = () =>
	formatDay(new Date().toISOString(), useLocale() as Locale, { month: 'long' });

/** Everybody's face with what they did this month; a tap shows how chores are shared out. */
export function MonthFaces({
	members,
	completions,
	currentMemberId,
	onOpen,
}: MonthProps & { onOpen: () => void }) {
	const t = useTranslations('chores.fairness');
	const tRow = useTranslations('chores.row');
	const month = useMonth();
	const people = members.map((member) => ({
		...member,
		label: member.id === currentMemberId ? tRow('you') : member.name,
		count: completions[member.id] ?? 0,
	}));
	return (
		<section aria-labelledby="chores-month" className="relative flex min-w-0 flex-col gap-3">
			<div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3">
				<h2 id="chores-month" className="min-w-0">
					{t('doneIn', { month })}
				</h2>
				{/* Its target covers the faces as well. */}
				<Button
					variant="ghost"
					size="sm"
					aria-haspopup="dialog"
					aria-label={t('openAria', {
						list: people.map(({ label, count }) => `${label} ${count}`).join(', '),
					})}
					className="static -mr-3.5 ml-auto after:inset-0 after:size-full after:translate-0"
					onClick={onOpen}
				>
					{t('title')}
				</Button>
			</div>
			<div aria-hidden className="-mx-3 flex flex-wrap gap-y-3 text-center">
				{people.map((member) => (
					<span key={member.id} className="flex min-w-17 flex-1 flex-col items-center px-1">
						<MemberAvatar name={member.name} size={60} />
						<span className="mt-1.5 text-2xl font-extrabold">{member.count}</span>
						<span className="w-full truncate text-meta text-muted-foreground">{member.label}</span>
					</span>
				))}
			</div>
		</section>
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
	const count = (id: string) => completions[id] ?? 0;
	const total = members.reduce((sum, member) => sum + count(member.id), 0);
	const most = Math.max(1, ...members.map((member) => count(member.id)));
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
					<p className="flex flex-col items-center text-center">
						<span className="text-6xl font-extrabold">{total}</span>
						<span className="text-body text-muted-foreground">
							{t('totalIn', { count: total, month })}
						</span>
					</p>
					<ul className="flex flex-col gap-1">
						{members.map((member) => {
							const row = fairness.rows.find((entry) => entry.id === member.id);
							return (
								<li key={member.id} className="flex min-h-17 min-w-0 items-center gap-3.5">
									<MemberAvatar name={member.name} size={48} />
									<span className="flex min-w-0 flex-1 flex-col gap-1.5">
										<span className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3">
											<span className="min-w-0 text-body font-semibold [overflow-wrap:anywhere]">
												{member.id === currentMemberId ? tRow('you') : member.name}
											</span>
											<span className="text-meta text-muted-foreground">
												{row &&
													t('current', { count: row.assignedCount, away: String(!row.available) })}
											</span>
										</span>
										<span className="flex items-center gap-2.5">
											<span
												aria-hidden
												className="h-3 min-w-3 rounded-full"
												style={{
													width: `${(count(member.id) / most) * 100}%`,
													backgroundColor: barColour(member.name),
													opacity: count(member.id) ? 1 : 0.25,
												}}
											/>
											<span className="text-body font-bold">{count(member.id)}</span>
										</span>
									</span>
								</li>
							);
						})}
					</ul>
					<div className="flex items-center gap-3.5">
						{suggested && <MemberAvatar name={suggested.name} size={48} />}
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
