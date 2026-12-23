import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { CSSProperties, ReactNode } from 'react';
import { richArgument } from '@/components/entry/rich-argument';
import { ThingPhoto, ThingTile } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { formatTimeFull } from '@/core/utils/time';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { choreThing, expenseThing } from '@/shared/things';
import { systemAmountText } from '../chat-system';

interface SystemMessageProps {
	shareCode: string;
	systemKind: string | null;
	payload: Record<string, unknown> | null;
	createdAt: string;
	currentMemberId: string;
	/** One line instead of a poster, for all but the first few in a row. */
	compact: boolean;
}

const LINK_FOCUS = 'outline-none focus-visible:ring-3 focus-visible:ring-ring';

function asString(value: unknown, fallback: string): string {
	return typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback;
}

/** What happened in the flat, between the messages: an expense as a receipt, a chore as a poster. */
export function SystemMessage({
	shareCode,
	systemKind,
	payload,
	createdAt,
	currentMemberId,
	compact,
}: SystemMessageProps) {
	const t = useTranslations('chat.system');
	const locale = useLocale() as Locale;
	const data = payload ?? {};
	const actor = asString(data.actorName, t('someone'));
	const name = richArgument(<b key="actor">{actor}</b>);
	const isOwn = data.actorMemberId === currentMemberId;
	switch (systemKind) {
		case 'member.joined':
		case 'member.left': {
			const member = asString(data.name, t('someone'));
			return (
				<SystemPill picture={<MemberAvatar name={member} size={24} />}>
					{t(systemKind === 'member.joined' ? 'joined' : 'left', { name: member })}
				</SystemPill>
			);
		}
		case 'expense.created': {
			const title = asString(data.description, '');
			const amount = systemAmountText(data, locale);
			const expenseId = asString(data.expenseId, '');
			// Older messages carry no expenseId and lead nowhere.
			const href = expenseId
				? `/wg/${encodeURIComponent(shareCode)}/expenses?highlight=${encodeURIComponent(expenseId)}`
				: undefined;
			const thing = expenseThing(title);
			if (compact || !title || !amount) {
				const description = title || t('anExpense');
				return (
					<SystemPill href={href} picture={<ThingTile thing={thing} size={26} tinted />}>
						{amount
							? t.rich('expenseCreated', {
									actor,
									description,
									amount: richArgument(<span key="amount">{amount}</span>),
								})
							: t('expenseCreatedNoAmount', { actor, description })}
					</SystemPill>
				);
			}
			return (
				<Poster href={href} className="min-h-[10.25rem] bg-post-expense">
					<ByLine actor={actor}>
						{isOwn ? t('expenseByYou') : t.rich('expenseBy', { actor: name })}
					</ByLine>
					<span className="story-receipt relative isolate mt-2.5 -ms-1 flex w-fit max-w-[60%] min-w-[9.5rem] -rotate-3 flex-col px-4 py-4 text-[#1b1813]">
						<span className="line-clamp-2 border-b border-dashed border-[#1b1813]/45 pb-1 text-[0.9375rem] leading-[1.2] font-bold break-words">
							{title}
						</span>
						<span
							className="pt-1.5 leading-[1.05] font-extrabold tracking-[-0.035em] whitespace-nowrap"
							style={{ fontSize: `min(2.125rem, ${Math.round(88 / amount.length)}cqw)` }}
						>
							{amount}
						</span>
					</span>
					<PosterPhoto className="bottom-1.5 h-[80%]">
						<ThingPhoto thing={thing} box={138} className="rotate-2 thing-shadow" />
					</PosterPhoto>
					<Time
						at={createdAt}
						locale={locale}
						className="absolute end-3 bottom-2.5 rounded-full bg-background px-2 py-0.5 text-foreground"
					/>
				</Poster>
			);
		}
		case 'chore.completed': {
			const title = asString(data.title, '');
			const thing = choreThing(title);
			if (compact || !title) {
				return (
					<SystemPill picture={<ThingTile thing={thing} size={26} tinted />}>
						{title ? t('choreCompleted', { actor, title }) : t('choreCompletedNoTitle', { actor })}
					</SystemPill>
				);
			}
			return (
				<Poster className="min-h-[7.5rem] bg-post-chore text-on-post-chore">
					<ByLine actor={actor}>
						{isOwn ? t('choreByYou') : t.rich('choreBy', { actor: name })}
					</ByLine>
					<span
						className="mt-1 line-clamp-3 w-[58%] pb-[0.08em] leading-[1.05] font-extrabold tracking-[-0.035em] break-words"
						style={titleSize(title)}
					>
						{title}
					</span>
					<Time at={createdAt} locale={locale} className="mt-1" />
					<PosterPhoto className="inset-y-0">
						<ThingPhoto thing={thing} box={126} className="-rotate-2 thing-shadow" />
					</PosterPhoto>
				</Poster>
			);
		}
		default:
			return <SystemPill>{t('unknown')}</SystemPill>;
	}
}

/** Only words of this length may be hyphenated; short ones move to the next line whole. */
const HYPHENATE_FROM = 13;

/** Large, but never so large that the longest word of the title has to break beside the photo. */
function titleSize(title: string): CSSProperties {
	const longest = Math.max(...title.split(/[\s-]+/).map((word) => word.length));
	return {
		fontSize: `max(1.0625rem, min(1.6875rem, ${Math.round(95 / longest)}cqw))`,
		...(longest >= HYPHENATE_FROM ? { hyphens: 'auto' } : {}),
	};
}

function Poster({
	href,
	className,
	children,
}: {
	href?: string | undefined;
	className: string;
	children: ReactNode;
}) {
	const look = cn(
		'@container relative isolate mx-[23px] flex flex-col items-start overflow-hidden rounded-[1.5rem] p-4 pb-3.5 shadow-[0_1px_2px_rgb(70_50_10/0.14)] before:absolute before:inset-0 before:-z-2 before:bg-[radial-gradient(ellipse_at_72%_25%,rgb(255_255_255/0.42),transparent_65%)] dark:shadow-none dark:before:opacity-15',
		className,
	);
	return href ? (
		<Link href={href} className={cn(look, LINK_FOCUS, 'active:brightness-97')}>
			{children}
		</Link>
	) : (
		<div className={look}>{children}</div>
	);
}

function ByLine({ actor, children }: { actor: string; children: ReactNode }) {
	return (
		<span className="flex max-w-[62%] items-center gap-2 text-sm leading-[1.125rem]">
			<MemberAvatar name={actor} size={26} />
			<span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
		</span>
	);
}

function PosterPhoto({ className, children }: { className: string; children: ReactNode }) {
	return (
		<span
			aria-hidden
			className={cn('absolute end-2 -z-1 flex w-[40%] items-center justify-center', className)}
		>
			{children}
		</span>
	);
}

function Time({ at, locale, className }: { at: string; locale: Locale; className: string }) {
	return (
		<time
			dateTime={at}
			title={formatTimeFull(at, locale)}
			className={cn('text-xs leading-4', className)}
		>
			{dateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(new Date(at))}
		</time>
	);
}

/** One line in the middle of the history. */
function SystemPill({
	picture,
	href,
	children,
}: {
	picture?: ReactNode;
	href?: string | undefined;
	children: ReactNode;
}) {
	const look =
		'relative mx-auto flex min-h-8 w-fit max-w-[calc(100%-2rem)] items-center gap-2 rounded-2xl bg-background py-1 ps-1.5 pe-3 text-meta text-muted-foreground shadow-[0_1px_1.5px_rgb(70_50_10/0.12)] dark:shadow-none';
	const content = (
		<>
			{picture}
			<span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
		</>
	);
	return href ? (
		// The after pseudo-element extends the tap area to 44px without making the line taller.
		<Link
			href={href}
			className={cn(look, LINK_FOCUS, 'after:absolute after:inset-x-0 after:-inset-y-1.5')}
		>
			{content}
		</Link>
	) : (
		<p className={look}>{content}</p>
	);
}
