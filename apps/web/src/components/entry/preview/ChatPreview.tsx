import { useLocale, useTranslations } from 'next-intl';
import { type CSSProperties, useState } from 'react';
import { Button } from '@/components/ui/button';
import { MemberAvatar, memberTint } from '@/components/wg/MemberAvatar';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';

const MESSAGES = [
	['Lea', 'first', '19:42'],
	['Emma', 'second', '19:44'],
	['Mika', 'third', '19:45'],
] as const;

/** The conversation, with a field that only answers on this page. */
export function ChatPreview() {
	const t = useTranslations('entry.preview.chat');
	const locale = useLocale() as Locale;
	const [own, setOwn] = useState<ReadonlyArray<{ text: string; time: string }>>([]);
	const [draft, setDraft] = useState('');
	return (
		<div className="chat-paper -mx-5 flex flex-col gap-3 px-5 py-4">
			<ul aria-live="polite" className="flex flex-col gap-3">
				{MESSAGES.map(([name, text, time]) => {
					const { backgroundColor, color } = memberTint(name);
					return (
						<li key={text} className="flex items-end gap-2">
							<MemberAvatar name={name} size={36} />
							<p
								style={{ '--tint': backgroundColor, '--shade': color } as CSSProperties}
								className="flex max-w-[80%] flex-col rounded-3xl rounded-bl-md bg-[color-mix(in_oklab,var(--tint)_55%,#fff)] px-4 py-2.5 dark:bg-[color-mix(in_oklab,var(--tint)_28%,#1b1b19)]"
							>
								<span className="text-meta font-bold text-(--shade) dark:text-(--tint)">
									{name}
								</span>
								<span className="text-body">{t(text)}</span>
								<span className="self-end text-xs opacity-75">{time}</span>
							</p>
						</li>
					);
				})}
				{own.map(({ text, time }, index) => (
					<li
						// biome-ignore lint/suspicious/noArrayIndexKey: messages are only ever added at the end.
						key={index}
						className="flex max-w-[80%] flex-col self-end rounded-3xl rounded-br-md bg-yellow px-4 py-2.5 text-on-yellow motion-safe:animate-in motion-safe:zoom-in-75 motion-safe:slide-in-from-bottom-4 motion-safe:duration-250"
					>
						<span className="text-body [overflow-wrap:anywhere]">{text}</span>
						<span className="self-end text-xs opacity-75">{time}</span>
					</li>
				))}
			</ul>
			<form
				onSubmit={(event) => {
					event.preventDefault();
					const text = draft.trim();
					if (!text) return;
					const time = dateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' });
					setOwn((now) => [...now, { text, time: time.format(new Date()) }]);
					setDraft('');
				}}
				className="flex items-center gap-2 rounded-full bg-background p-1.5 shadow-float focus-within:ring-2 focus-within:ring-ring"
			>
				<input
					value={draft}
					onChange={(event) => setDraft(event.target.value)}
					maxLength={200}
					autoComplete="off"
					enterKeyHint="send"
					aria-label={t('placeholder')}
					placeholder={t('placeholder')}
					className="h-11 min-w-0 flex-1 bg-transparent px-4 text-base outline-none placeholder:text-muted-foreground"
				/>
				{draft.trim() !== '' && (
					<Button
						type="submit"
						// Keeps the focus, and with it the keyboard, in the field.
						onMouseDown={(event) => event.preventDefault()}
						className="h-11 rounded-full px-4.5 font-semibold motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-90 motion-safe:duration-150"
					>
						{t('send')}
					</Button>
				)}
			</form>
		</div>
	);
}
