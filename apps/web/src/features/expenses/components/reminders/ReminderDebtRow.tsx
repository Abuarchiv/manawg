'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useRef } from 'react';
import { BellIcon, CheckIcon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SwipeRow } from '@/components/wg/SwipeRow';
import type { Thing } from '@/shared/things';

interface ReminderDebtRowProps {
	/** Takes the focus when its reminder button is gone after sending. */
	id: string;
	/** What most of the debt is for. */
	thing: Thing;
	debtor: string;
	line: string;
	amount: string;
	/** Since when the debt is open, or when the next reminder is possible. */
	note: string | null;
	/** The reminder button of this row; without one nothing can be sent right now. */
	action?: ReactNode;
	reminded: boolean;
	/** Shows the debt at the top with everything about it. */
	onSelect: () => void;
}

/** One open debt: its largest expense with the face of who owes it. */
export function ReminderDebtRow({
	id,
	thing,
	debtor,
	line,
	amount,
	note,
	action,
	reminded,
	onSelect,
}: ReminderDebtRowProps) {
	const t = useTranslations('expenses-debts.remind');
	const actionRef = useRef<HTMLSpanElement>(null);
	return (
		<li>
			<SwipeRow
				right={
					action
						? {
								icon: BellIcon,
								label: t('idle'),
								onCommit: () => actionRef.current?.querySelector('button')?.click(),
							}
						: undefined
				}
			>
				<div className="flex min-w-0 items-center pr-5">
					<button
						id={id}
						type="button"
						onClick={onSelect}
						className="flex min-h-15 min-w-0 flex-1 items-center gap-3 rounded-xl py-1.5 pr-2 pl-5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.97]"
					>
						<span aria-hidden className="relative shrink-0">
							<span className="flex size-[56px] items-center justify-center">
								<ThingPhoto thing={thing} box={62} />
							</span>
							<MemberAvatar
								name={debtor}
								size={26}
								className="absolute -right-1.5 -bottom-1 ring-[2.5px] ring-background"
							/>
						</span>
						<span className="flex min-w-0 flex-1 flex-col">
							<span className="text-sm [overflow-wrap:anywhere]">{line}</span>
							<span className="text-lg font-bold whitespace-nowrap">{amount}</span>
							{note && <span className="text-meta text-muted-foreground">{note}</span>}
						</span>
					</button>
					{action ? (
						<span ref={actionRef} className="shrink-0">
							{action}
						</span>
					) : (
						reminded && (
							<span
								aria-hidden
								className="flex size-[44px] shrink-0 items-center justify-center rounded-full bg-yellow text-on-yellow duration-300 animate-in zoom-in-50"
							>
								<CheckIcon className="size-5" strokeWidth={3} />
							</span>
						)
					)}
				</div>
			</SwipeRow>
		</li>
	);
}
