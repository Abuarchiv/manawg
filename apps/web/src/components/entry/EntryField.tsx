import type { ComponentProps } from 'react';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { AlertIcon } from '@/components/ui/icons';
import { Input } from '@/components/ui/input';
import { cn } from '@/shared/lib/cn';

/** The character counter appears once the value is this close to its limit. */
const COUNTER_THRESHOLD = 8;

/** What is wrong with a field, right below it; `<id>-error` ties the two together. */
export function EntryFieldError({ id, children }: { id: string; children: string }) {
	return (
		<p
			role="alert"
			id={`${id}-error`}
			className="flex gap-1.5 text-meta font-medium text-destructive-text motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200"
		>
			<AlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
			<span className="min-w-0 [overflow-wrap:break-word]">{children}</span>
		</p>
	);
}

/** One answer on a tile of its own: the label sits inside, so the whole tile is the field. */
export function EntryField({
	id,
	label,
	hint,
	error,
	className,
	...props
}: ComponentProps<typeof Input> & {
	id: string;
	label: string;
	/** Line below the tile, read out with the field. */
	hint?: string | undefined;
	/** What is wrong with the answer; marks the field. */
	error?: string | null | undefined;
	value: string;
}) {
	const invalid = Boolean(error);
	const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ');
	const { maxLength, value } = props;
	return (
		<Field data-invalid={invalid}>
			{/* With very large text the label leaves the tile: it needs more than one line. */}
			<div className="@container relative">
				<div className="pointer-events-none absolute inset-x-5 top-2.5 z-1 flex justify-between gap-2 text-xs @max-[14rem]:static @max-[14rem]:mb-1">
					<FieldLabel
						htmlFor={id}
						className="truncate text-xs font-medium @max-[14rem]:whitespace-normal text-muted-foreground group-data-[invalid=true]/field:text-destructive-text"
					>
						{label}
					</FieldLabel>
					{maxLength !== undefined && value.length >= maxLength - COUNTER_THRESHOLD && (
						<span
							className={
								value.length >= maxLength ? 'text-destructive-text' : 'text-muted-foreground'
							}
						>
							{value.length}/{maxLength}
						</span>
					)}
				</div>
				<Input
					{...props}
					id={id}
					aria-invalid={invalid}
					aria-describedby={described || undefined}
					className={cn(
						'h-auto min-h-16 rounded-3xl border-transparent bg-secondary px-5 pt-6.5 pb-2 font-semibold placeholder:font-normal @max-[14rem]:pt-2',
						className,
					)}
				/>
			</div>
			{error && (
				<div className="px-5">
					<EntryFieldError id={id}>{error}</EntryFieldError>
				</div>
			)}
			{hint && (
				<FieldDescription id={`${id}-hint`} className="px-5">
					{hint}
				</FieldDescription>
			)}
		</Field>
	);
}
