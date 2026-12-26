import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { type Missing, SubmitButton } from '@/components/wg/SubmitButton';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import type { SaveBlocker } from './save-blocker';

/**
 * The save button and above it the one reason why it cannot save yet, else a hint. It stays usable:
 * a tap leads to what has to change.
 */
export function ExpenseFormFoot({
	blocker,
	hint,
	fullHint,
	missing,
	saving,
	label,
	accessibleName,
	compact,
	onDistribute,
	onSaveAsExpense,
}: {
	blocker: SaveBlocker | null;
	/** Worth a look before saving; never in the way of it. */
	hint: string | null;
	/** The hint uncut, for screen readers. */
	fullHint: string | null;
	missing: Missing | null;
	saving: boolean;
	label: string;
	accessibleName: string;
	/** The keyboard covers the safe area, so more of the form stays visible. */
	compact: boolean;
	/** Gives what is left of the amount to the others. */
	onDistribute: (openCents: number) => void;
	/** Only for a fixed cost, which can also be entered as an expense. */
	onSaveAsExpense: (() => void) | undefined;
}) {
	const t = useTranslations('expenses-form');
	const message = useMessage();
	const openCents = blocker?.openCents ?? 0;
	return (
		<div
			className={cn(
				// The fields run out softly above the button, so it shows that there is more.
				"relative flex shrink-0 flex-col bg-popover px-5 pt-2 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-6 before:bg-linear-to-t before:from-popover before:to-transparent before:content-['']",
				compact ? 'pb-2' : 'pb-[max(1.25rem,env(safe-area-inset-bottom))]',
				// While it cannot save, the button looks the way it does with a field missing.
				blocker &&
					'[&_[type=submit]]:bg-muted [&_[type=submit]]:text-muted-foreground dark:[&_[type=submit]]:bg-accent',
			)}
		>
			<div
				className={cn(
					'flex flex-wrap items-center justify-between gap-x-3 gap-y-1',
					(blocker || hint) && 'pb-2',
				)}
			>
				{/* Always there, so that a screen reader hears the change. */}
				<output
					className={cn(
						'min-w-0 text-balance',
						openCents === 0
							? 'w-full text-center text-sm text-muted-foreground'
							: 'text-body font-semibold max-[350px]:text-sm',
						openCents < 0 && 'w-full text-center text-destructive-text',
						!blocker && 'line-clamp-2 break-words',
					)}
				>
					{blocker ? (
						message(blocker.reason)
					) : hint === fullHint ? (
						hint
					) : (
						<>
							<span aria-hidden="true">{hint}</span>
							<span className="sr-only">{fullHint}</span>
						</>
					)}
				</output>
				{openCents > 0 && (
					<Button
						type="button"
						variant="secondary"
						className="max-[350px]:px-3"
						disabled={saving}
						onClick={() => onDistribute(openCents)}
					>
						{t('split.distribute')}
					</Button>
				)}
			</div>
			<SubmitButton missing={blocker ? null : missing} pending={saving} aria-label={accessibleName}>
				{label}
			</SubmitButton>
			{onSaveAsExpense && (
				<Button
					type="button"
					size="lg"
					variant="secondary"
					className="mt-2"
					disabled={saving}
					onClick={onSaveAsExpense}
				>
					{t('submit.saveAsExpense')}
				</Button>
			)}
		</div>
	);
}
