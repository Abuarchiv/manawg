import { useTranslations } from 'next-intl';
import { FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { cn } from '@/shared/lib/cn';

/** Long amounts step down; the vw limit keeps them on one line at 320 px with 200 % text. */
function inputSize(length: number): string {
	if (length <= 7) return 'text-[min(4rem,18vw)]!';
	return length <= 9 ? 'text-[min(3.25rem,14vw)]!' : 'text-[min(2.25rem,10vw)]!';
}

interface BigAmountInputProps {
	id: string;
	label: string;
	value: string;
	onChange: (value: string) => void;
	/** One quiet line under the amount, for example the share per person. */
	note: string | null;
	error: string | null;
	disabled: boolean;
}

/** The amount as the largest thing in the sheet. The field grows with what is typed. */
export function BigAmountInput({
	id,
	label,
	value,
	onChange,
	note,
	error,
	disabled,
}: BigAmountInputProps) {
	const t = useTranslations('expenses-recurring.form');
	const placeholder = t('amountPlaceholder');
	const size = inputSize(value.length);
	return (
		<div className="flex flex-col items-center pt-2 text-center">
			<FieldLabel htmlFor={id} className="sr-only">
				{label}
			</FieldLabel>
			{/* A tap next to the digits also lands in the field. */}
			<label
				htmlFor={id}
				className={cn(
					size,
					'flex w-full cursor-text items-baseline justify-center gap-[0.12em] font-extrabold tracking-[-0.045em]',
					error && 'text-destructive-text',
				)}
			>
				{/* An input cannot size itself to its text everywhere, so invisible text sets the width. */}
				<span className="relative min-w-0 leading-[1.15]">
					<span aria-hidden className="invisible px-[0.06em] whitespace-pre">
						{value || placeholder}
					</span>
					<Input
						id={id}
						type="text"
						inputMode="decimal"
						autoComplete="off"
						value={value}
						onChange={(event) => onChange(event.target.value)}
						placeholder={placeholder}
						disabled={disabled}
						enterKeyHint="next"
						aria-invalid={Boolean(error)}
						aria-describedby={error ? `${id}-error` : undefined}
						className={cn(
							size,
							'absolute inset-0 h-full rounded-none border-0 bg-transparent p-0 text-center leading-[inherit] font-[inherit] tracking-[inherit] placeholder:text-foreground/25 focus-visible:ring-0 disabled:bg-transparent disabled:opacity-100 aria-invalid:ring-0',
						)}
					/>
				</span>
				<span
					aria-hidden
					className={cn('text-[0.72em] font-bold', !value && !error && 'text-foreground/25')}
				>
					€
				</span>
			</label>
			<p className="min-h-5 text-sm text-muted-foreground">{note}</p>
			<FieldError id={`${id}-error`}>{error}</FieldError>
		</div>
	);
}
