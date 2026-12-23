import type { ComponentProps } from 'react';
import { EntryFieldError } from '@/components/entry/EntryField';
import entry from '@/components/entry/entry.module.css';
import { FieldDescription, FieldLabel, Field as UiField } from '@/components/ui/field';
import { cn } from '@/shared/lib/cn';
import { EMAIL_CODE_LENGTH } from './use-email-code';

const PLACES = Array.from({ length: EMAIL_CODE_LENGTH }, (_, place) => place);

/**
 * The mailed code, one digit per place. It stays a single text field lying over the places, so
 * pasting, autofill from the mail and screen readers work as in any other field.
 */
export function CodeField({
	id,
	label,
	hint,
	value,
	onValueChange,
	error,
	...props
}: Omit<ComponentProps<'input'>, 'onChange'> & {
	id: string;
	label: string;
	hint: string;
	value: string;
	onValueChange: (value: string) => void;
	error: string | null;
}) {
	const invalid = error !== null;
	const next = Math.min(value.length, EMAIL_CODE_LENGTH - 1);
	return (
		<UiField data-invalid={invalid}>
			<FieldLabel htmlFor={id}>{label}</FieldLabel>
			<div className="group/code @container relative">
				<div aria-hidden className={cn('flex gap-1.5', invalid && entry.shake)}>
					{PLACES.map((place) => {
						const digit = value[place];
						return (
							<span
								key={place}
								className={cn(
									'flex h-15 min-w-0 flex-1 items-center justify-center rounded-[0.625rem] border-2 border-transparent bg-secondary text-[length:min(1.75rem,8cqw)] font-extrabold text-foreground transition-colors duration-150',
									place === 3 && 'mr-1.5',
									place === next && 'group-focus-within/code:border-ring',
									invalid && 'border-destructive/60 bg-rose',
								)}
							>
								{digit && (
									<span className="motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-150">
										{digit}
									</span>
								)}
							</span>
						);
					})}
				</div>
				<input
					{...props}
					id={id}
					type="text"
					inputMode="numeric"
					autoComplete="one-time-code"
					value={value}
					onChange={(event) =>
						onValueChange(event.target.value.replace(/\D/g, '').slice(0, EMAIL_CODE_LENGTH))
					}
					aria-invalid={invalid}
					aria-describedby={invalid ? `${id}-error` : `${id}-hint`}
					className="absolute inset-0 size-full bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent"
				/>
			</div>
			{error ? (
				<EntryFieldError id={id}>{error}</EntryFieldError>
			) : (
				<FieldDescription id={`${id}-hint`}>{hint}</FieldDescription>
			)}
		</UiField>
	);
}
