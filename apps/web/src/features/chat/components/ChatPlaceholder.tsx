import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { ThingPhoto } from '@/components/ui/thing';
import { SoloInviteRow } from '@/components/wg/SoloInviteRow';
import { cn } from '@/shared/lib/cn';

const THEIRS = 'rounded-[1.25rem] rounded-bl-[0.375rem] bg-background dark:bg-secondary';
const OWN =
	'self-end rounded-[1.25rem] rounded-br-[0.375rem] bg-[color-mix(in_oklab,var(--own)_55%,var(--background))]';

/** The history while it loads: bubbles left and right where the messages will be. */
export function ChatBubbleSkeletons() {
	return (
		<div className="flex flex-col px-[15px] pb-3.5" aria-hidden>
			<div className="grid grid-cols-[32px_minmax(0,1fr)] items-end gap-x-[9px]">
				<Skeleton className={cn(THEIRS, 'col-start-2 mb-[3px] h-14 w-3/5')} />
				<Skeleton className="size-8 rounded-full bg-background dark:bg-secondary" />
				<Skeleton className={cn(THEIRS, 'h-20 w-4/5 rounded-tl-[0.375rem]')} />
			</div>
			<Skeleton className={cn(OWN, 'mt-3.5 mb-[3px] h-10 w-2/5')} />
			<Skeleton className={cn(OWN, 'h-16 w-3/5 rounded-tr-[0.375rem]')} />
			<div className="mt-3.5 grid grid-cols-[32px_minmax(0,1fr)] items-end gap-x-[9px]">
				<Skeleton className="size-8 rounded-full bg-background dark:bg-secondary" />
				<Skeleton className={cn(THEIRS, 'h-14 w-3/5')} />
			</div>
		</div>
	);
}

export function ChatLoadingPlaceholder() {
	const t = useTranslations('chat.placeholder');
	return (
		<output className="block">
			<ChatBubbleSkeletons />
			<span className="sr-only">{t('loading')}</span>
		</output>
	);
}

export function ChatLoadErrorPlaceholder({ onRetry }: { onRetry: () => void }) {
	const t = useTranslations('chat.placeholder');
	return (
		<Empty role="alert" className="flex-[1_0_auto]">
			<EmptyHeader>
				<EmptyTitle>{t('loadFailed')}</EmptyTitle>
			</EmptyHeader>
			<EmptyContent>
				<Button type="button" className="min-h-11 rounded-full px-5" onClick={onRetry}>
					{t('retry')}
				</Button>
			</EmptyContent>
		</Empty>
	);
}

export function ChatEmptyPlaceholder({ alone }: { alone: boolean }) {
	const t = useTranslations('chat.placeholder');
	return (
		<Empty className="flex-[1_0_auto]">
			<EmptyMedia>
				<ThingPhoto thing="mailbox" box={210} className="thing-shadow" />
			</EmptyMedia>
			<EmptyHeader>
				<EmptyTitle className="text-2xl font-extrabold tracking-[-0.03em]">
					{t('emptyTitle')}
				</EmptyTitle>
				{!alone && <EmptyDescription className="text-base">{t('emptyHint')}</EmptyDescription>}
			</EmptyHeader>
			{alone && <SoloInviteRow centered text={t('aloneHint')} />}
		</Empty>
	);
}
