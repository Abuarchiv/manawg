'use client';

import { useTranslations } from 'next-intl';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { cn } from '@/shared/lib/cn';
import type { Announcement } from './announcement-types';

/**
 * Shortcuts to posts the viewer took on that sit further down the board, in the pale green of the
 * pressed button there. One shares its line with the title, several scroll below it.
 */
export function MyOpenAnnouncements({
	items,
	authorName,
	onSelect,
}: {
	items: Announcement[];
	authorName: (item: Announcement) => string;
	onSelect: (id: string) => void;
}) {
	const t = useTranslations('pinboard.mine');
	const several = items.length > 1;
	return (
		<section
			aria-labelledby="my-announcements"
			className={cn(
				'flex min-w-0',
				several ? 'flex-col gap-2' : 'flex-wrap items-center gap-x-3 gap-y-2',
			)}
		>
			<h2
				id="my-announcements"
				className="min-w-0 text-sm font-semibold font-stretch-normal [overflow-wrap:anywhere]"
			>
				{t('title')}
			</h2>
			<ul
				className={cn(
					'flex min-w-0',
					several ? '-mx-4 gap-2 overflow-x-auto px-4 [scrollbar-width:none]' : 'flex-1 basis-40',
				)}
			>
				{items.map((item) => (
					<li key={item.id} className={several ? 'shrink-0' : 'min-w-0 flex-1'}>
						<button
							type="button"
							tabIndex={0}
							onClick={() => onSelect(item.id)}
							className={cn(
								'flex min-h-11 items-center gap-2 rounded-full bg-brand-soft py-1.5 pr-4 pl-2 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.97]',
								several ? 'max-w-56' : 'w-full',
							)}
						>
							<MemberAvatar name={authorName(item)} size={32} />
							<span className="min-w-0 truncate">{item.content}</span>
						</button>
					</li>
				))}
			</ul>
		</section>
	);
}
