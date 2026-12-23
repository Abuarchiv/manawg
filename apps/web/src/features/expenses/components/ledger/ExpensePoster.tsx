import type { Ref } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import type { Expense } from '@/features/expenses/expense-types';
import { cn } from '@/shared/lib/cn';
import { CATEGORY_GROUNDS, expensePicture, wordBreaks } from './expense-picture';
import { hideBrokenPhoto, POSTER_BOX, posterPhoto } from './photo-place';
import { RollingAmount } from './RollingAmount';

const WORDS = 'max-w-[min(100%,max(54%,9rem))]';

/** An expense as a picture: the largest ones in the ledger, and the top of its sheet. */
export function ExpensePoster({
	expense,
	payer,
	lines,
	photoClassName,
	titleClassName,
	ref,
}: {
	expense: Expense;
	payer: string;
	/** Short facts under the amount. */
	lines: string[];
	photoClassName?: string;
	titleClassName?: string;
	ref?: Ref<HTMLSpanElement>;
}) {
	const picture = expensePicture(expense.description, expense.category);
	return (
		<span
			ref={ref}
			onErrorCapture={hideBrokenPhoto}
			className={cn(
				'@container relative isolate flex min-h-52 w-full shrink-0 flex-col justify-end overflow-hidden rounded-3xl p-5 text-left',
				CATEGORY_GROUNDS[expense.category],
			)}
		>
			<ThingPhoto
				key={picture}
				thing={picture}
				box={POSTER_BOX}
				className={cn(
					// Upright until a flight from the row has landed, then it leans over.
					'thing-shadow absolute -z-10 [rotate:var(--tilt,0deg)] [transition:rotate_450ms_cubic-bezier(0.3,1.5,0.5,1)_360ms] starting:[rotate:0deg]',
					// Large text fills the lower half: the photo moves up beside the face.
					'@max-[12rem]:top-4! @max-[12rem]:right-4! @max-[12rem]:bottom-auto! @max-[12rem]:origin-top-right @max-[12rem]:scale-70 @max-[12rem]:[rotate:0deg]',
					photoClassName,
				)}
				style={posterPhoto(picture)}
			/>
			<MemberAvatar
				name={payer}
				size={44}
				className="mb-auto ring-3 ring-white dark:ring-background"
			/>
			<span
				className={cn(
					'mt-3 text-lg font-bold [overflow-wrap:anywhere] @max-[12rem]:hyphens-auto',
					WORDS,
					wordBreaks(expense.description),
					titleClassName,
				)}
			>
				{expense.description}
			</span>
			<RollingAmount
				cents={expense.amountCents}
				currency={expense.currency}
				rem={2.75}
				className="max-w-[62%] max-[350px]:max-w-[54%] @max-[12rem]:max-w-full!"
			/>
			{lines.map((line) => (
				<span key={line} className={cn(WORDS, 'text-sm font-medium')}>
					{line}
				</span>
			))}
		</span>
	);
}
