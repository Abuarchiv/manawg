import { useTranslations } from 'next-intl';
import { cn } from '@/shared/lib/cn';
import { personStyle } from '../chat-person';
import { splitBody } from '../chat-text';
import styles from './chat.module.css';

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
						? 'rounded-[0.375rem] bg-brand px-[3px] text-on-brand'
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
