'use client';

import { useTranslations } from 'next-intl';
import { useId, useRef, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { SheetBar } from '@/components/wg/SheetBar';
import type { Message } from '@/shared/i18n/message';
import { isSingleEmoji, QUICK_REACTIONS } from '../chat-pure';

const EMOJIS = [
	...QUICK_REACTIONS,
	...['🎉', '🔥', '👏', '👀', '😅', '🥳'],
	...['✅', '❌', '🤝', '💪', '😴', '🤔'],
	...['🍕', '🍝', '☕', '🍻', '🧹', '🛒'],
];

/**
 * Sizes in px and vw: a row keeps its columns with large text, and the button's extended tap area
 * (which grows with the text) must not cover the neighbours.
 */
export const EMOJI_BUTTON =
	'h-[44px] min-h-0 w-full p-0 text-[min(28px,7.5vw)] leading-none after:hidden';

/** More emojis for a reaction, and a field for any other one from the phone's keyboard. */
export function EmojiPicker({
	onSelect,
}: {
	/** Resolves with the reason when the reaction was not saved. */
	onSelect: (emoji: string) => Promise<Message | null>;
}) {
	const t = useTranslations('chat.picker');
	const [custom, setCustom] = useState('');
	const [pending, setPending] = useState(false);
	const [error, setError] = useState<'failed' | 'invalid' | null>(null);
	const pendingRef = useRef(false);
	const errorId = useId();

	async function select(emoji: string) {
		const value = emoji.trim();
		if (!value || pendingRef.current) return;
		if (!isSingleEmoji(value)) {
			setError('invalid');
			return;
		}
		pendingRef.current = true;
		setPending(true);
		setError(null);
		// On success the sheet closes; only a failure is reported here.
		const failure = await onSelect(value);
		pendingRef.current = false;
		setPending(false);
		if (failure) setError('failed');
	}

	return (
		<>
			<SheetBar title={t('title')} />
			<div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-5 pb-5">
				<div className="grid grid-cols-6 gap-y-2">
					{EMOJIS.map((emoji) => (
						<Button
							key={emoji}
							variant="ghost"
							disabled={pending}
							aria-label={t('emojiAria', { emoji })}
							className={EMOJI_BUTTON}
							onClick={() => void select(emoji)}
						>
							{emoji}
						</Button>
					))}
				</div>
				{error && (
					<Alert variant="destructive">
						<AlertDescription id={errorId}>{t(error)}</AlertDescription>
					</Alert>
				)}
				<form
					className="flex min-w-0 items-center gap-1 rounded-2xl bg-secondary p-1 has-[input:focus-visible]:ring-1 has-[input:focus-visible]:ring-input"
					onSubmit={(event) => {
						event.preventDefault();
						void select(custom);
					}}
				>
					<Input
						value={custom}
						onChange={(event) => {
							setCustom(event.target.value);
							setError(null);
						}}
						aria-invalid={error === 'invalid'}
						aria-describedby={error ? errorId : undefined}
						disabled={pending}
						aria-label={t('customLabel')}
						placeholder={t('customLabel')}
						className="h-11 min-w-0 flex-1 border-0 bg-transparent px-4 focus-visible:ring-0"
					/>
					<Button type="submit" className="min-h-11 shrink-0" disabled={pending || !custom.trim()}>
						{pending ? <Spinner /> : t('ok')}
					</Button>
				</form>
			</div>
		</>
	);
}
