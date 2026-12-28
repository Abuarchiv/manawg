import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
import { formatTimeFull, relativeTimeMessage } from '@/core/utils/time';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import type { Announcement } from './announcement-types';

/** Who wrote it; for the viewer that is "you". */
export function AuthorName({ memberId, name }: { memberId: string; name: string }) {
	const t = useTranslations('home.stories');
	const { identity } = useWg();
	return memberId === identity.memberId ? t('you') : name;
}

/** What the post wants and when it was written. */
export function PostMeta({
	announcement,
}: {
	announcement: Pick<Announcement, 'createdAt' | 'kind'>;
}) {
	const t = useTranslations('pinboard.kind');
	return (
		<span className="text-meta text-muted-foreground">
			{/* An info asks for nothing, so its kind says nothing either. */}
			{announcement.kind !== 'info' && `${t(announcement.kind)}, `}
			<PostTime at={announcement.createdAt} />
		</span>
	);
}

export function PostTime({ at }: { at: string }) {
	const render = useMessage();
	const locale = useLocale() as Locale;
	return (
		<time dateTime={at} title={formatTimeFull(at, locale)}>
			{render(relativeTimeMessage(at, Date.now(), locale))}
		</time>
	);
}

/** Head of a post that stands alone: avatar, name and one quiet line below. */
export function PostAuthor({
	announcement,
	name,
	children,
}: {
	announcement: Pick<Announcement, 'authorMemberId' | 'createdAt' | 'kind'>;
	name: string;
	/** Controls on the right of the same row. */
	children?: ReactNode;
}) {
	return (
		// With large text the controls move below instead of squeezing the name.
		<div className="flex min-w-0 flex-wrap items-center gap-3">
			<MemberAvatar name={name} size={40} />
			<div className="flex min-w-0 flex-1 basis-20 flex-col">
				<span className="text-body font-semibold [overflow-wrap:anywhere]">
					<AuthorName memberId={announcement.authorMemberId} name={name} />
				</span>
				<PostMeta announcement={announcement} />
			</div>
			{children}
		</div>
	);
}
