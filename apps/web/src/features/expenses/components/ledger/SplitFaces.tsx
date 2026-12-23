import { useLocale, useTranslations } from 'next-intl';
import { CheckIcon } from '@/components/ui/icons';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { formatEuroCents } from '@/core/utils/money';
import type { ExpenseSplitShare } from '@/features/expenses/expense-types';
import { cn } from '@/shared/lib/cn';

const NAME = 'line-clamp-2 w-full leading-4.5 font-medium hyphens-auto [overflow-wrap:anywhere]';

interface SplitFacesProps {
	members: ReadonlyArray<{ id: string; name: string }>;
	identityMemberId: string;
	/** Who shares an equal split; null means everyone. */
	participantIds: readonly string[] | null;
	/** Missing when the shares are typed: the faces then only show the result. */
	onChange: ((ids: string[] | null) => void) | undefined;
	/** What would be saved right now; null while the form does not add up. */
	splits: readonly ExpenseSplitShare[] | null;
	currency: string;
	disabled: boolean;
}

/** Who shares the expense: a tap on a face takes the person out or back in. */
export function SplitFaces({
	members,
	identityMemberId,
	participantIds,
	onChange,
	splits,
	currency,
	disabled,
}: SplitFacesProps) {
	const locale = useLocale();
	const t = useTranslations('expenses-form.split');
	const tFields = useTranslations('expenses-form.fields');
	const shareOf = (id: string) =>
		splits?.find((split) => split.debtorMemberId === id)?.amountCents ?? 0;
	const chosen = new Set(
		onChange
			? (participantIds ?? members.map((member) => member.id))
			: members.filter((member) => !splits || shareOf(member.id) > 0).map((member) => member.id),
	);

	function toggle(id: string, checked: boolean): void {
		const next = new Set(chosen);
		if (checked) next.add(id);
		else next.delete(id);
		onChange?.(next.size === members.length ? null : [...next]);
	}

	return (
		<fieldset
			aria-label={t('participantsAria')}
			className="flex min-w-0 flex-wrap gap-x-0.5 gap-y-3"
		>
			{members.map((member) => {
				const name = member.id === identityMemberId ? tFields('you') : member.name;
				const taking = chosen.has(member.id);
				// A long name gets slightly smaller type before it breaks.
				const longest = Math.max(...name.split(/[\s-]/).map((word) => word.length));
				const nameStyle = {
					fontSize: `clamp(0.6875rem, ${(100 / (longest * 0.58)).toFixed(1)}cqi, 0.875rem)`,
				};
				const share = splits && taking && formatEuroCents(shareOf(member.id), currency, { locale });
				return (
					<div
						key={member.id}
						className={cn(
							'@container relative flex max-w-24 min-w-16 flex-1 flex-col items-center gap-1 rounded-xl text-center has-focus-visible:ring-3 has-focus-visible:ring-ring',
							onChange &&
								'cursor-pointer motion-safe:active:scale-95 motion-safe:transition-transform',
						)}
					>
						<span className="relative">
							<MemberAvatar
								name={member.name}
								size={56}
								className={cn(
									'transition-[opacity,filter,scale] duration-250 ease-[cubic-bezier(0.3,1.6,0.5,1)]',
									!taking && 'scale-80 opacity-45 grayscale',
								)}
							/>
							{onChange && (
								<span
									aria-hidden
									className={cn(
										// Far enough out to leave the letter alone.
										'absolute -right-[9px] -bottom-[5px] flex size-[22px] items-center justify-center rounded-full bg-yellow text-on-yellow ring-2 ring-popover transition-[scale,opacity] duration-250 ease-[cubic-bezier(0.3,1.6,0.5,1)]',
										!taking && 'scale-0 opacity-0',
									)}
								>
									<CheckIcon strokeWidth={3} className="size-[13px]" />
								</span>
							)}
						</span>
						{onChange ? (
							<>
								<input
									type="checkbox"
									id={`participant-${member.id}`}
									checked={taking}
									onChange={(event) => toggle(member.id, event.target.checked)}
									// Somebody has to carry the cost: the last person stays in.
									disabled={disabled || (taking && chosen.size === 1)}
									className="absolute inset-0 size-full cursor-[inherit] opacity-0"
								/>
								<label
									htmlFor={`participant-${member.id}`}
									className={cn(NAME, !taking && 'text-muted-foreground')}
									style={nameStyle}
								>
									{name}
								</label>
							</>
						) : (
							<span className={cn(NAME, !taking && 'text-muted-foreground')} style={nameStyle}>
								{name}
							</span>
						)}
						{/* What each one really pays: cents that cannot be shared evenly are not hidden. */}
						<span className="-mt-1 flex min-h-5 items-center font-semibold whitespace-nowrap">
							{share && (
								// Neighbours must not touch: a long amount gets smaller type.
								<span
									style={{
										fontSize: `min(0.875rem, ${(100 / (share.length * 0.58)).toFixed(1)}cqi)`,
									}}
								>
									{share}
								</span>
							)}
						</span>
					</div>
				);
			})}
		</fieldset>
	);
}
