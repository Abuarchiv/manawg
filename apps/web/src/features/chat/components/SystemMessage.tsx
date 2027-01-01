import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { CSSProperties, ReactNode } from 'react';
import { richArgument } from '@/components/entry/rich-argument';
import { ThingPhoto, ThingTile } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { formatTimeFull } from '@/core/utils/time';
import { dateTimeFormat, listFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { choreThing, expenseThing } from '@/shared/things';
import { joinedNames, systemAmountText } from '../chat-system';

interface SystemMessageProps {
	shareCode: string;
	systemKind: string | null;
	payload: Record<string, unknown> | null;
	createdAt: string;
	currentMemberId: string;
	/** One line instead of a poster, for all but the first few in a row. */
	compact: boolean;
}

/** So many faces stand before the names of those who joined. */
const FACES = 3;
const LINK_FOCUS = 'outline-none focus-visible:ring-3 focus-visible:ring-ring';

function asString(value: unknown, fallback: string): string {
	return typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback;
}

/** What happened in the flat, between the messages: an expense or a chore as a small poster. */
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
		case 'member.joined': {
			const names = joinedNames(data);
			if (names.length === 0) names.push(t('someone'));
			return (
				<SystemPill
					picture={
						<span className="flex shrink-0 -space-x-1">
							{names.slice(0, FACES).map((member, index) => (
								// biome-ignore lint/suspicious/noArrayIndexKey: two people may share a name
								<MemberAvatar key={index} name={member} size={20} />
							))}
						</span>
					}
				>
					{t('joined', { name: listFormat(locale).format(names), count: names.length })}
				</SystemPill>
			);
		}
		case 'member.left': {
			const member = asString(data.name, t('someone'));
			return (
				<SystemPill picture={<MemberAvatar name={member} size={20} />}>
					{t('left', { name: member })}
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
			const thing = expenseThing(title, locale);
			if (compact || !title || !amount) {
				const description = title || t('anExpense');
				return (
					<SystemPill href={href} picture={<ThingTile thing={thing} size={32} />}>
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
				<Poster href={href} className="min-h-[6.5rem] bg-card">
					<ByLine actor={actor}>
						{isOwn ? t('expenseByYou') : t.rich('expenseBy', { actor: name })}
					</ByLine>
					<span className="mt-1 line-clamp-2 w-[58%] text-body leading-snug font-medium break-words">
						{title}
					</span>
					<span
						className="leading-[1.1] font-cut whitespace-nowrap"
						style={{ fontSize: `min(2.125rem, ${Math.round(100 / amount.length)}cqw)` }}
					>
						{amount}
					</span>
					<Time at={createdAt} locale={locale} className="mt-1" />
					<PosterPhoto className="inset-y-0">
						<ThingPhoto thing={thing} box={126} className="thing-shadow" />
					</PosterPhoto>
				</Poster>
			);
		}
		case 'chore.completed': {
			const title = asString(data.title, '');
			const thing = choreThing(title, locale);
			if (compact || !title) {
				return (
					<SystemPill picture={<ThingTile thing={thing} size={32} />}>
						{title ? t('choreCompleted', { actor, title }) : t('choreCompletedNoTitle', { actor })}
					</SystemPill>
				);
			}
			return (
				<Poster className="min-h-[6.5rem] bg-card">
					<ByLine actor={actor}>
						{isOwn ? t('choreByYou') : t.rich('choreBy', { actor: name })}
					</ByLine>
					<span
						className="mt-1 line-clamp-3 w-[58%] pb-[0.08em] leading-[1.05] font-cut break-words"
						style={titleSize(title)}
					>
						{title}
					</span>
					<Time at={createdAt} locale={locale} className="mt-1" />
					<PosterPhoto className="inset-y-0">
						<ThingPhoto thing={thing} box={126} className="thing-shadow" />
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
		'@container relative isolate mx-auto flex w-[min(19rem,calc(100%-1.5rem))] flex-col items-start overflow-hidden rounded-[1.5rem] p-4 pb-3.5',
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
			<MemberAvatar name={actor} size={32} />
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
		'relative mx-auto flex min-h-8 w-fit max-w-[calc(100%-2rem)] items-center gap-2 rounded-full bg-background/75 py-1 ps-1.5 pe-3 text-meta text-foreground/80 dark:bg-background/60';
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
