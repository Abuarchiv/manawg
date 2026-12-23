import { useTranslations } from 'next-intl';
import { cn } from '@/shared/lib/cn';
import { personStyle } from '../chat-person';
import { extractLinks, type MentionSegment, splitMentions } from '../chat-text';
import styles from './chat.module.css';

type TextPart = MentionSegment & { href?: string };

/** Splits a body into plain text, "@Name" mentions and links; every character stays, once. */
function splitBody(body: string, names: readonly string[]): TextPart[] {
	// The capture group puts every link candidate at an odd index.
	return body.split(/(https?:\/\/[^\s<>"']+)/giu).flatMap((part, index): TextPart[] => {
		const href = index % 2 === 1 ? extractLinks(part)[0] : undefined;
		if (!href) return part ? splitMentions(part, names) : [];
		// Sentence punctuation that extractLinks leaves out stays plain text behind the link.
		let end = part.length;
		while (
			/[.,;:!?)\]}]/u.test(part.charAt(end - 1)) &&
			extractLinks(part.slice(0, end - 1))[0] === href
		)
			end--;
		const rest = part.slice(end);
		return [{ text: part.slice(0, end), href }, ...(rest ? [{ text: rest }] : [])];
	});
}

interface MessageTextProps {
	body: string;
	names: readonly string[];
	/** Name of the viewer: a mention of them stands out. */
	ownName: string | undefined;
}

export function MessageText({ body, names, ownName }: MessageTextProps) {
	const tCommon = useTranslations('common');
	return splitBody(body, names).map((part, index) =>
		part.href ? (
			<a
				// biome-ignore lint/suspicious/noArrayIndexKey: the parts of a body are static
				key={index}
				href={part.href}
				target="_blank"
				rel="noopener noreferrer"
				aria-label={tCommon('opensInNewTab', { label: part.text })}
				// Above the bubble's own button, which covers the rest of the text.
				className="relative z-1 rounded-sm underline underline-offset-3 outline-none focus-visible:ring-3 focus-visible:ring-ring"
			>
				{part.text}
			</a>
		) : part.mention ? (
			<span
				// biome-ignore lint/suspicious/noArrayIndexKey: the parts of a body are static
				key={index}
				style={personStyle(part.mention)}
				className={cn(
					'font-bold',
					part.mention === ownName
						? 'rounded-[0.375rem] bg-yellow px-[3px] text-on-yellow'
						: [styles.person, 'text-(--name)'],
				)}
			>
				{part.text}
			</span>
		) : (
			part.text
		),
	);
}
