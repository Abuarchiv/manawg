import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { PhotoOffIcon } from '@/components/ui/icons';
import { cn } from '@/shared/lib/cn';

/** The picture somebody attached to a post; opens in full in a new tab. */
export function PostImage({
	url,
	actionSubject,
	className,
}: {
	url: string;
	actionSubject: string;
	className?: string;
}) {
	const t = useTranslations('pinboard.card');
	const tCommon = useTranslations('common');
	const [failed, setFailed] = useState(false);
	return (
		<a
			href={url}
			target="_blank"
			rel="noopener noreferrer"
			aria-label={tCommon('opensInNewTab', { label: t('imageAria', { subject: actionSubject }) })}
			className="relative block overflow-hidden rounded-xl motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]"
		>
			{failed ? (
				<span className="flex h-24 items-center justify-center bg-muted text-muted-foreground">
					<PhotoOffIcon aria-hidden />
				</span>
			) : (
				// biome-ignore lint/performance/noImgElement: user-uploaded storage URL, next/image is not used for these
				<img
					src={url}
					alt=""
					loading="lazy"
					onError={() => setFailed(true)}
					className={cn('w-full object-cover', className)}
				/>
			)}
		</a>
	);
}
