'use client';

import { Check, Loader2, Megaphone } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { ThingTile } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useText } from '@/components/wg/use-text';
import type { TodayImportantItem } from '@/composition/dashboard-insights';
import { formatEuroCents } from '@/core/utils/money';
import { getChoreStatus } from '@/features/chores/chore-status';
import {
	ChoreCompleteDialog,
	completeTriggerLabel,
} from '@/features/chores/components/ChoreCompleteDialog';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { choreThing, expenseThing, type Thing } from '@/shared/things';
import type { HomeChoreCompletion } from '../_hooks/use-home-chore-completion';

function RowPicture({ item, title }: { item: TodayImportantItem; title: string }) {
	if (item.people) {
		const several = item.people.length > 1;
		return (
			<span className="flex w-13 shrink-0">
				{item.people.slice(0, 2).map((name, index) => (
					<MemberAvatar
						key={name}
						name={name}
						size={several ? 34 : 52}
						className={several ? cn('ring-2 ring-background', index > 0 && '-ml-3.5') : ''}
					/>
				))}
			</span>
		);
	}
	if (item.kind === 'announcement') {
		return (
			<span className="flex size-13 shrink-0 items-center justify-center rounded-lg bg-lemon">
				<Megaphone className="size-5.5" aria-hidden />
			</span>
		);
	}
	const things: Partial<Record<TodayImportantItem['kind'], Thing>> = {
		chore: choreThing(title),
		recurring: expenseThing(title),
		absence: 'travelbag',
	};
	return <ThingTile thing={things[item.kind]} name={title} tinted={item.kind === 'chore'} />;
}

export function TodayRow({
	item,
	completion,
}: {
	item: TodayImportantItem;
	completion: HomeChoreCompletion;
}) {
	const t = useTranslations('home.forYou');
	const text = useText();
	const locale = useLocale() as Locale;
	const title = text(item.title);
	const checkable = item.kind === 'chore' && item.isPersonal && Boolean(item.entityId);
	const action = getChoreStatus(item.expectedNextDueAt ?? '').action;
	const pending = completion.pendingChoreId === item.entityId;
	return (
		<li className="flex min-w-0 items-center gap-2">
			<Link
				href={item.href}
				className="flex min-h-17 min-w-0 flex-1 items-center gap-3.5 rounded-xl py-2 outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:active:scale-[0.98] motion-safe:transition-transform motion-safe:duration-150"
			>
				<RowPicture item={item} title={title} />
				<span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3">
					<span className="flex min-w-28 flex-1 flex-col">
						<span className="line-clamp-2 text-body font-semibold break-words">{title}</span>
						<span className="text-meta text-muted-foreground">
							{pending ? t('saving') : text(item.detail)}
						</span>
					</span>
					{item.amountCents !== undefined && !pending && (
						<span className="text-body font-semibold whitespace-nowrap">
							{formatEuroCents(Math.abs(item.amountCents), item.currency, { locale })}
						</span>
					)}
				</span>
			</Link>
			{checkable && (
				<>
					<Button
						variant="outline"
						size="icon"
						className="shrink-0"
						aria-label={text(completeTriggerLabel(title, action))}
						// aria-disabled instead of disabled: otherwise the button loses focus while saving.
						aria-disabled={pending}
						onClick={() => {
							if (!pending) completion.check(item);
						}}
					>
						{pending ? (
							<Loader2 className="animate-spin" aria-hidden />
						) : (
							<Check strokeWidth={2.4} aria-hidden />
						)}
					</Button>
					<ChoreCompleteDialog
						open={completion.confirmItem?.entityId === item.entityId}
						title={title}
						action={action}
						busy={pending}
						error={completion.completeError}
						onCancel={completion.cancel}
						onConfirm={() => void completion.confirm(item)}
					/>
				</>
			)}
		</li>
	);
}
