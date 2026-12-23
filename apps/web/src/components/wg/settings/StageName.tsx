'use client';

import { useTranslations } from 'next-intl';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Button } from '@/components/ui/button';
import { PencilIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/Toast';
import type { Message } from '@/shared/i18n/message';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';

/** Width of a name on the stage. The keys take `--face-room` on the right (key-ring.module.css). */
export const BESIDE_FACE =
	'max-w-[calc(100%-var(--face-room))] hyphens-auto [overflow-wrap:anywhere]';

/** Large letters that shrink until the longest word, or in a field the whole text, fits the width. */
function largeName(text: string, field: boolean): string {
	const letters = field
		? text.length
		: Math.max(...text.split(/[\s-]+/).map((word) => word.length));
	const width = field ? '100cqw - 80px' : '100cqw - var(--face-room)';
	const max = !field && text.length > 22 ? '1.875rem' : '2.25rem';
	return `clamp(min(1.375rem, 10cqw), (${width}) / ${(letters + 1.5) * 0.6}, ${max})`;
}

/** A name on the stage. A tap turns it into a text field at the same place and in the same letters. */
export function StageName({
	id,
	value,
	label,
	edit,
	hint,
	savedText,
	maxLength,
	save,
	editing,
	onEditing,
	locked = false,
	onType,
	large = false,
}: {
	id: string;
	value: string;
	/** Above the field while editing. */
	label: string;
	/** What a tap does, read out after the name. */
	edit: string;
	/** What the change does elsewhere. */
	hint?: string;
	savedText: string;
	maxLength: number;
	/** Resolves to the problem, or null once saved. */
	save: (name: string) => Promise<Message | null>;
	editing: boolean;
	onEditing: (editing: boolean) => void;
	/** Another name is being edited: one at a time, so no half-typed name gets lost. */
	locked?: boolean;
	onType?: (name: string) => void;
	large?: boolean;
}) {
	const t = useTranslations('settings.actions');
	const m = useMessage();
	const toast = useToast();
	const [shown, setShown] = useState(value);
	const [name, setName] = useState(value);
	const [pending, setPending] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const button = useRef<HTMLButtonElement>(null);
	const field = useRef<HTMLInputElement>(null);
	const letters = large ? 'leading-[1.12] font-bold tracking-[-0.05em]' : 'text-base font-medium';
	// The page gets the saved name a moment after the field has closed.
	useEffect(() => setShown(value), [value]);

	function type(next: string): void {
		setName(next);
		setError(null);
		onType?.(next);
	}

	function open(): void {
		// At once, or iOS opens no keyboard for the field.
		flushSync(() => {
			type(shown);
			onEditing(true);
		});
		field.current?.focus({ preventScroll: true });
		field.current?.setSelectionRange(shown.length, shown.length);
	}

	function close(): void {
		flushSync(() => onEditing(false));
		button.current?.focus({ preventScroll: true });
	}

	async function submit(event: FormEvent): Promise<void> {
		event.preventDefault();
		if (pending) return;
		const trimmed = name.trim();
		if (!trimmed) {
			setError(t('nameMissing'));
			field.current?.focus();
			return;
		}
		if (trimmed === value) return close();
		setPending(true);
		setError(null);
		const problem = await save(trimmed);
		setPending(false);
		if (problem) {
			setError(m(problem));
			field.current?.focus();
			return;
		}
		toast.success(savedText);
		setShown(trimmed);
		close();
	}

	if (!editing) {
		return (
			<button
				ref={button}
				type="button"
				disabled={locked}
				onClick={open}
				className={cn(
					'relative min-h-11 text-left outline-none after:absolute after:-inset-x-2 after:inset-y-0 after:rounded-2xl after:outline-ring [@media(any-hover:hover)]:focus-visible:after:outline-3 motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:active:scale-[0.97]',
					BESIDE_FACE,
					letters,
					!locked && 'pr-[max(1.375rem,0.6em)]',
				)}
				style={large ? { fontSize: largeName(shown, false) } : undefined}
			>
				{shown}
				{!locked && (
					<>
						{/* Without a width of its own the pencil never wraps away from the last letter. */}
						<span className="relative">
							<PencilIcon
								className="absolute top-[54%] -translate-y-1/2 left-[max(0.375rem,0.2em)] size-[max(1rem,0.4em)] opacity-80"
								aria-hidden
							/>
						</span>{' '}
						<span className="sr-only">{edit}</span>
					</>
				)}
			</button>
		);
	}
	return (
		<form
			noValidate
			onSubmit={(event) => void submit(event)}
			onKeyDown={(event) => {
				if (event.key === 'Escape' && !pending) close();
			}}
			className={cn('grid w-full gap-2.5', !large && 'mt-3')}
		>
			<label htmlFor={id} className="text-meta font-semibold text-foreground/75">
				{label}
			</label>
			<input
				ref={field}
				id={id}
				value={name}
				maxLength={maxLength}
				onChange={(event) => type(event.target.value)}
				autoComplete="off"
				enterKeyHint="done"
				// Not disabled: that would close the keyboard and lose the focus.
				readOnly={pending}
				aria-invalid={error !== null}
				aria-describedby={error || hint ? `${id}-note` : undefined}
				className={cn(
					'-mx-3 -mt-1 min-h-13 w-[calc(100%+1.5rem)] rounded-[1.25rem] bg-white/65 px-3 outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:ring-2 aria-invalid:ring-destructive dark:bg-white/12',
					letters,
					// The keys lie on this end.
					large && 'pr-[92px]',
				)}
				style={large ? { fontSize: largeName(name, true) } : undefined}
			/>
			{error ? (
				<p id={`${id}-note`} role="alert" className="text-meta font-medium text-destructive-text">
					{error}
				</p>
			) : (
				hint && (
					<p id={`${id}-note`} className="text-meta text-pretty text-foreground/75">
						{hint}
					</p>
				)
			)}
			<div className="flex flex-wrap gap-2">
				<Button type="submit" className="min-h-11 px-5" aria-busy={pending}>
					{pending && <Spinner aria-hidden />}
					{t('save')}
				</Button>
				<Button
					type="button"
					variant="ghost"
					className="min-h-11 px-5"
					disabled={pending}
					onClick={close}
				>
					{t('cancel')}
				</Button>
			</div>
		</form>
	);
}
