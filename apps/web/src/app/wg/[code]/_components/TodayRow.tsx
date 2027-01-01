'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { CheckIcon } from '@/components/ui/icons';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { PersonThing } from '@/components/wg/PersonThing';
import { SwipeRow } from '@/components/wg/SwipeRow';
import { useText } from '@/components/wg/use-text';
import { useWg } from '@/components/wg/WgContextProvider';
import { isFreeDueChore, type TodayImportantItem } from '@/composition/dashboard-insights';
import { formatMoney, normalizeCurrency } from '@/core/utils/money';
import { completeTriggerLabel, getChoreStatus } from '@/features/chores/chore-status';
import { ChoreCompleteDialog } from '@/features/chores/components/ChoreCompleteDialog';
import { CompletionMark } from '@/features/chores/components/CompletionMark';
import { EventPicture } from '@/features/events/components/EntryPicture';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { haptic } from '@/shared/lib/haptics';
import { choreThing, expenseThing, groceryThing, type Thing } from '@/shared/things';
import { postThing } from '@/shared/things/post-thing';
import type { HomeChoreCompletion } from '../_hooks/use-home-chore-completion';
import { TakeOverButton } from './TakeOverButton';

function RowPicture({ item, title }: { item: TodayImportantItem; title: string }) {
	const locale = useLocale() as Locale;
	if (item.people) {
		const several = item.people.length > 1;
		return (
			<span className="relative flex size-10 shrink-0">
				{item.people.slice(0, 2).map((name, index) => (
					<MemberAvatar
						key={name}
						name={name}
						size={several ? 26 : 40}
						// Two people stand diagonally, so both initials stay readable.
						className={
							several
								? cn(
										'absolute',
										index > 0 ? 'right-0 bottom-0 ring-2 ring-background' : 'top-0 left-0',
									)
								: ''
						}
					/>
				))}
			</span>
		);
	}
	if (item.kind === 'event')
		return (
			<span className="flex size-10 shrink-0 items-center justify-center">
				<EventPicture title={title} size={40} />
			</span>
		);
	const things: Partial<Record<TodayImportantItem['kind'], Thing>> = {
		chore: choreThing(title, locale),
		recurring: expenseThing(title, locale),
		absence: 'suitcase',
		announcement: postThing(title, locale) ?? 'mailbox',
	};
	if (item.kind === 'shopping')
		return <PersonThing things={[groceryThing(title, locale) ?? 'tote']} size={40} />;
	return <PersonThing things={[things[item.kind] ?? 'receipt']} size={40} />;
}

export function TodayRow({
	item,
	completion,
}: {
	item: TodayImportantItem;
	completion: HomeChoreCompletion;
}) {
	const { wg } = useWg();
	const tStage = useTranslations('home.stage');
	const text = useText();
	const locale = useLocale() as Locale;
	const title = text(item.title);
	const checkable = item.kind === 'chore' && item.isPersonal && Boolean(item.entityId);
	const action = getChoreStatus(item.expectedNextDueAt ?? '', wg.timeZone).action;
	const pending = completion.pendingChoreId === item.entityId;
	const checked = checkable && completion.checkedChoreId === item.entityId;

	// Who and how much belong together: "Du schuldest Mika", the sum below.
	const sum =
		item.amountCents !== undefined
			? formatMoney(Math.abs(item.amountCents), normalizeCurrency(item.currency), { locale })
			: undefined;

	function complete() {
		if (pending) return;
		if (action !== 'catchUp') haptic('light');
		completion.check(item, 'row');
	}

	const row = (
		// Below 14rem the text is enlarged: the words take the whole row and the check stands under them.
		<div className="@container">
			<div className="flex min-w-0 items-center gap-2 px-5 @max-[14rem]:flex-wrap @max-[14rem]:pb-3">
				<Link
					href={item.href}
					className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-xl py-1.5 outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98] @max-[14rem]:basis-full"
				>
					<span aria-hidden className="flex shrink-0 @max-[14rem]:hidden">
						<RowPicture item={item} title={title} />
					</span>
					<span className="flex min-w-0 flex-1 flex-col">
						<span className="line-clamp-2 text-body font-semibold break-words hyphens-auto @max-[14rem]:line-clamp-none">
							{sum && !item.sum ? `${title} ${text(item.detail)}` : title}
						</span>
						<span className="text-meta text-muted-foreground">
							{item.sum ? text(item.sum) : (sum ?? text(item.detail))}
						</span>
					</span>
				</Link>
				{isFreeDueChore(item, wg.timeZone) && <TakeOverButton item={item} title={title} />}
				{checkable && (
					<>
						<Button
							variant="outline"
							size="icon"
							className={cn(
								'mr-1 size-7 border-[1.5px] border-input @max-[14rem]:h-auto @max-[14rem]:w-auto @max-[14rem]:gap-2 @max-[14rem]:px-4 @max-[14rem]:py-2',
								checked &&
									'border-brand bg-brand text-on-brand hover:bg-brand motion-safe:scale-110 dark:bg-brand',
							)}
							aria-label={text(completeTriggerLabel(title, action))}
							data-complete={item.entityId}
							// aria-disabled instead of disabled: otherwise the button loses focus while saving.
							aria-disabled={pending}
							onClick={complete}
						>
							{(pending || checked) && (
								<CompletionMark
									completing={pending}
									completed={checked}
									strokeWidth={3}
									className="[&_svg]:size-4"
								/>
							)}
							<span className="hidden @max-[14rem]:inline">{tStage('done')}</span>
						</Button>
						<ChoreCompleteDialog
							open={completion.confirmItem?.entityId === item.entityId}
							title={title}
							busy={pending}
							error={completion.completeError}
							onCancel={completion.cancel}
							onConfirm={() => void completion.confirm(item, 'row')}
						/>
					</>
				)}
			</div>
		</div>
	);
	if (!checkable) return row;
	return (
		<SwipeRow right={{ icon: CheckIcon, label: tStage('done'), onCommit: complete }}>
			{row}
		</SwipeRow>
	);
}
