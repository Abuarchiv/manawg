'use client';

import Link from 'next/link';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Checkbox } from '@/components/animate-ui/components/base/checkbox';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/Toast';
import { ThingTile } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SheetBar } from '@/components/wg/SheetBar';
import { RowButton } from '@/components/wg/settings/rows';
import { useWg } from '@/components/wg/WgContextProvider';
import { apiFetch } from '@/core/infra/api-client';
import { formatEuroCents } from '@/core/utils/money';
import { expensePicture } from '@/features/expenses/components/ledger/expense-picture';
import type { RecurringExpense, RecurringSplit } from '@/features/expenses/expense-types';
import { recurringSaveError } from '@/features/expenses/recurring-errors';
import {
	type MissingTemplate,
	missingKey,
	takeInBody,
	templatesMissingPeople,
} from '@/features/expenses/recurring-missing';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { haptic } from '@/shared/lib/haptics';

type Entry = MissingTemplate<RecurringExpense>;

/** "Leave it like this" is remembered on this device, per WG and member. */
function useLeftAsIs(storageKey: string) {
	// Unknown until storage was read, so a row the member put away does not flash on load.
	const [left, setLeft] = useState<ReadonlySet<string> | null>(null);
	useEffect(() => {
		try {
			const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
			setLeft(new Set(Array.isArray(stored) ? stored.map(String) : []));
		} catch {
			setLeft(new Set());
		}
	}, [storageKey]);
	function leave(keys: string[]): void {
		const next = new Set([...(left ?? []), ...keys]);
		setLeft(next);
		try {
			localStorage.setItem(storageKey, JSON.stringify([...next]));
		} catch {
			// With blocked storage it stays put away for this view.
		}
	}
	return { left, leave };
}

/**
 * One row for fixed costs that leave out someone who moved in later, and the sheet that takes them
 * in. Only for whoever may change those templates.
 */
export function MissingPeople({
	templates,
	onChanged,
	onEdit,
}: {
	templates: RecurringExpense[];
	/** Read the templates again. */
	onChanged: () => void;
	/** Opens a template on this page; without it the sheet links to the fixed costs. */
	onEdit?: (template: RecurringExpense) => void;
}) {
	const t = useTranslations('expenses-recurring.missing');
	const message = useMessage();
	const format = useFormatter();
	const toast = useToast();
	const { wg, members, identity, isAdmin } = useWg();
	const { left, leave } = useLeftAsIs(`manawg:recurring-missing:${wg.id}:${identity.memberId}`);
	const [open, setOpen] = useState(false);
	const [skipped, setSkipped] = useState<ReadonlySet<string>>(new Set());
	const [saving, setSaving] = useState(false);
	const entries = left
		? templatesMissingPeople(templates, members, { memberId: identity.memberId, isAdmin }, left)
		: [];
	const nameOf = (id: string) => members.find((member) => member.id === id)?.name ?? '';
	const ids = [...new Set(entries.flatMap((entry) => entry.missing))];
	const names = format.list(ids.map(nameOf));
	const chosen = entries.filter((entry) => entry.splits && !skipped.has(entry.template.id));
	const chosenIds = [...new Set(chosen.flatMap((entry) => entry.missing))];
	const [first] = ids;

	async function takeIn(): Promise<void> {
		setSaving(true);
		let failure: string | null = null;
		for (const { template, splits } of chosen) {
			if (!splits) continue;
			const res = await apiFetch(
				`/api/wg/${encodeURIComponent(wg.shareCode)}/recurring-expenses/${encodeURIComponent(template.id)}`,
				{
					method: 'PATCH',
					memberId: identity.memberId,
					body: JSON.stringify(takeInBody(template, splits)),
				},
			);
			if (!res.ok) failure = res.error;
		}
		setSaving(false);
		onChanged();
		if (failure) {
			toast.error(message(recurringSaveError(failure, 'updated')));
			return;
		}
		haptic('medium');
		setOpen(false);
		toast.success(
			t('added', {
				names: format.list(chosenIds.map(nameOf)),
				count: chosenIds.length,
			}),
		);
	}

	return (
		<>
			{first && (
				<RowButton
					lead={<MemberAvatar name={nameOf(first)} size={48} />}
					label={t('row', {
						names,
						count: ids.length,
						what:
							entries.length > 2
								? t('several', { count: entries.length })
								: format.list(entries.map((entry) => entry.template.description)),
					})}
					detail={t('rowDetail')}
					onClick={() => {
						setSkipped(new Set());
						setOpen(true);
					}}
				/>
			)}
			<Drawer open={open && entries.length > 0} onOpenChange={setOpen}>
				<DrawerContent>
					<SheetBar title={t('title')} />
					<div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain mask-b-from-[calc(100%-1rem)] px-5 pb-4">
						<p className="text-meta text-pretty text-muted-foreground">{t('hint')}</p>
						<ul className="flex flex-col gap-1">
							{entries.map((entry) => (
								<TemplateLine
									key={entry.template.id}
									entry={entry}
									nameOf={nameOf}
									checked={!skipped.has(entry.template.id)}
									disabled={saving}
									onChange={(checked) => {
										const next = new Set(skipped);
										if (checked) next.delete(entry.template.id);
										else next.add(entry.template.id);
										setSkipped(next);
									}}
									editHref={`/wg/${encodeURIComponent(wg.shareCode)}/recurring?highlight=${encodeURIComponent(entry.template.id)}`}
									onEdit={
										onEdit &&
										(() => {
											setOpen(false);
											onEdit(entry.template);
										})
									}
								/>
							))}
						</ul>
					</div>
					<div className="flex shrink-0 flex-col gap-1 px-5 pt-2 pb-[max(1.25rem,var(--safe-area-bottom))]">
						{entries.some((entry) => entry.splits) && (
							<Button
								size="lg"
								className="w-full"
								disabled={saving || chosen.length === 0}
								onClick={() => void takeIn()}
							>
								{saving && <Spinner aria-hidden />}
								{t('add', { count: ids.length, name: nameOf(first ?? '') })}
							</Button>
						)}
						<Button
							variant="ghost"
							size="lg"
							className="w-full"
							disabled={saving}
							onClick={() => {
								setOpen(false);
								leave(
									entries.flatMap(({ template, missing }) =>
										missing.map((id) => missingKey(template.id, id)),
									),
								);
							}}
						>
							{t('leave')}
						</Button>
					</div>
				</DrawerContent>
			</Drawer>
		</>
	);
}

/** One template with what each person carries before and after. */
function TemplateLine({
	entry: { template, splits },
	nameOf,
	checked,
	disabled,
	onChange,
	editHref,
	onEdit,
}: {
	entry: Entry;
	nameOf: (id: string) => string;
	checked: boolean;
	disabled: boolean;
	onChange: (checked: boolean) => void;
	editHref: string;
	onEdit: (() => void) | undefined;
}) {
	const t = useTranslations('expenses-recurring.missing');
	const tRecurring = useTranslations('expenses-recurring');
	const locale = useLocale() as Locale;
	const money = (cents: number) => formatEuroCents(cents, template.currency, { locale });
	const boxId = `missing-${template.id}`;
	const lead = (
		<ThingTile thing={expensePicture(template.description, template.category, locale)} size={48} />
	);
	const head = (
		<>
			<span className="block text-body font-semibold [overflow-wrap:anywhere]">
				{template.description}
			</span>
			<span className="block text-meta text-muted-foreground">
				{money(template.amountCents)}{' '}
				{tRecurring('row.interval', { months: template.intervalMonths })}
			</span>
		</>
	);
	if (!splits) {
		return (
			<li className="flex items-start gap-3 py-2">
				{lead}
				<div className="min-w-0 flex-1">
					{head}
					<p className="text-meta text-pretty">{t('custom')}</p>
					<Button
						variant="secondary"
						className="mt-2"
						{...(onEdit
							? { onClick: onEdit }
							: { render: <Link href={editHref} />, nativeButton: false })}
					>
						{t('edit')}
					</Button>
				</div>
			</li>
		);
	}
	return (
		<li>
			<label htmlFor={boxId} className="flex min-h-14 items-start gap-3 py-2">
				{lead}
				<span className="min-w-0 flex-1">
					{head}
					<ShareChange before={template.splits} after={splits} nameOf={nameOf} money={money} />
				</span>
				<Checkbox
					id={boxId}
					className="relative mt-3 after:absolute after:-inset-3"
					checked={checked}
					disabled={disabled}
					onCheckedChange={(next) => onChange(next === true)}
				/>
			</label>
		</li>
	);
}

/** "Each pays x instead of y"; person by person when the shares differ by more than a cent. */
function ShareChange({
	before,
	after,
	nameOf,
	money,
}: {
	before: RecurringSplit[];
	after: RecurringSplit[];
	nameOf: (id: string) => string;
	money: (cents: number) => string;
}) {
	const t = useTranslations('expenses-recurring.missing');
	const span = (splits: RecurringSplit[]) => {
		const cents = splits.map((split) => split.amountCents);
		const low = Math.min(...cents);
		const high = Math.max(...cents);
		if (high - low > 1) return null;
		return low === high ? money(low) : t('range', { low: money(low), high: money(high) });
	};
	const was = span(before);
	const will = span(after);
	if (was && will) {
		return <span className="block text-meta">{t('each', { after: will, before: was })}</span>;
	}
	return after.map((split) => {
		const old = before.find((entry) => entry.debtorMemberId === split.debtorMemberId);
		const name = nameOf(split.debtorMemberId);
		return (
			<span key={split.debtorMemberId} className="block text-meta [overflow-wrap:anywhere]">
				{old
					? t('person', { name, after: money(split.amountCents), before: money(old.amountCents) })
					: t('newPerson', { name, after: money(split.amountCents) })}
			</span>
		);
	});
}
