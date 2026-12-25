import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { useOnlineStatus } from '@/core/hooks/use-online-status';
import { type Message, useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';

/** Below an own message the server does not have: why, and what one can do about it. */
export function UnsentNote({
	error,
	onRetry,
	onTakeBack,
}: {
	/** Missing after a reload. */
	error: Message | undefined;
	onRetry: () => void;
	onTakeBack: () => void;
}) {
	const t = useTranslations('chat.bubble');
	const render = useMessage();
	const online = useOnlineStatus();
	return (
		<div className="col-start-2 mt-1.5 flex max-w-[min(94%,18.125rem)] flex-col items-end gap-1.5 justify-self-end">
			<p
				role={online ? 'alert' : 'status'}
				className={cn(
					'rounded-2xl bg-background px-3 py-1.5 text-end text-meta text-balance shadow-[0_1px_2.5px_rgb(70_50_10/0.2)]',
					online ? 'text-destructive-text' : 'text-muted-foreground',
				)}
			>
				{online ? (error ? render(error) : t('failed')) : t('waiting')}
			</p>
			<div className="flex flex-wrap justify-end gap-1.5">
				<Button variant="outline" className="min-h-11 rounded-full px-4" onClick={onTakeBack}>
					{t('change')}
				</Button>
				{online && (
					<Button className="min-h-11 rounded-full px-4" onClick={onRetry}>
						{t('retry')}
					</Button>
				)}
			</div>
		</div>
	);
}
