'use client';

import {
	CalendarSync,
	Check,
	ChevronRight,
	CircleHelp,
	ExternalLink,
	RefreshCw,
	Trash2,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter } from '@/components/ui/drawer';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { SheetBar } from '@/components/wg/SheetBar';
import { CalendarLeaf } from '@/features/events/components/CalendarLeaf';
import { SHEET_FOOTER } from '@/features/events/components/EventStage';
import { useCalendarSubscription } from '@/features/events/hooks/use-calendar-subscription';
import { cn } from '@/shared/lib/cn';

const ACTION_ROW =
	'flex min-h-13 w-full items-center gap-3 border-b border-border text-left text-body font-medium outline-none last:border-b-0 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-muted-foreground';

function Guide({ title, children }: { title: string; children: ReactNode }) {
	return (
		<div>
			<p className="font-semibold">{title}</p>
			<p className="text-muted-foreground">{children}</p>
		</div>
	);
}

/** One quiet row at the end of the calendar; everything about the subscription is in its sheet. */
export function CalendarSubscriptionSection({ encodedShareCode }: { encodedShareCode: string }) {
	const t = useTranslations('events.subscription');
	const tCommon = useTranslations('common');
	const feed = useCalendarSubscription(encodedShareCode);
	const { subscription } = feed;
	const [open, setOpen] = useState(false);

	return (
		<>
			<button
				type="button"
				onClick={() => setOpen(true)}
				className="flex min-h-13 w-full min-w-0 items-center gap-3 rounded-xl text-left text-body font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]"
			>
				<CalendarSync className="size-5.5 shrink-0" aria-hidden />
				<span className="min-w-0 flex-1 hyphens-auto break-words">{t('summary')}</span>
				<ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
			</button>
			<Drawer open={open} onOpenChange={setOpen}>
				<DrawerContent>
					{/* At a large text size the title would break letter by letter; the intro says it too. */}
					<div className="@container shrink-0">
						<SheetBar title={<span className="@max-[14rem]:sr-only">{t('summary')}</span>} />
					</div>
					<div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-5 pb-7">
						<div className="flex flex-col items-center gap-4 pt-1 text-center">
							<CalendarLeaf date={new Date()} />
							<DrawerDescription className="max-w-72 text-base text-foreground">
								{t('intro')}
							</DrawerDescription>
						</div>
						{feed.error && (
							<Alert variant="destructive">
								<AlertDescription>{feed.error}</AlertDescription>
							</Alert>
						)}
						<p
							role="status"
							className="flex items-center justify-center gap-1.5 font-medium empty:hidden"
						>
							{feed.notice && (
								<>
									<Check className="size-4.5 shrink-0" strokeWidth={2.4} aria-hidden />
									{feed.notice}
								</>
							)}
						</p>
						{feed.loading && (
							<div role="status" aria-label={t('loading')}>
								<Skeleton className="h-18 w-full" />
							</div>
						)}
						{subscription && (
							<>
								<div className="flex min-w-0 flex-wrap items-center gap-3 rounded-xl bg-secondary py-2.5 pr-2.5 pl-4">
									<label className="flex min-w-32 flex-1 flex-col">
										<span className="text-meta text-muted-foreground">{t('linkLabel')}</span>
										<input
											type="url"
											readOnly
											value={subscription.feedUrl}
											className="w-full min-w-0 truncate bg-transparent font-medium outline-none"
										/>
									</label>
									<Button
										type="button"
										variant="outline"
										onClick={() => void feed.copyUrl()}
										className="shrink-0"
									>
										{feed.copyState === 'copied' ? t('copied') : t('copy')}
									</Button>
								</div>
								{feed.copyState === 'failed' && (
									<Alert variant="destructive">
										<AlertDescription>{t('copyFailed')}</AlertDescription>
									</Alert>
								)}
								<div className="flex min-w-0 flex-col">
									<a
										href={subscription.feedUrl}
										target="_blank"
										rel="noopener noreferrer"
										aria-label={tCommon('opensInNewTab', { label: t('open') })}
										className={ACTION_ROW}
									>
										<ExternalLink aria-hidden />
										{t('open')}
									</a>
									<button
										type="button"
										disabled={feed.busy}
										onClick={() => feed.setConfirm('rotate')}
										className={ACTION_ROW}
									>
										<RefreshCw aria-hidden />
										{t('rotate')}
									</button>
									<button
										type="button"
										disabled={feed.busy}
										onClick={() => feed.setConfirm('revoke')}
										className={ACTION_ROW}
									>
										<Trash2 aria-hidden />
										{t('revoke')}
									</button>
									<details className="group/guide">
										<summary
											className={cn(ACTION_ROW, 'list-none [&::-webkit-details-marker]:hidden')}
										>
											<CircleHelp aria-hidden />
											{t('manual')}
											<ChevronRight
												className="ml-auto transition-transform group-open/guide:rotate-90 motion-reduce:transition-none"
												aria-hidden
											/>
										</summary>
										<div className="flex flex-col gap-3 pt-3 text-sm">
											<Guide title={t('appleTitle')}>{t('appleSteps')}</Guide>
											<Guide title={t('androidTitle')}>{t('androidSteps')}</Guide>
										</div>
									</details>
								</div>
							</>
						)}
						<p className="text-sm text-muted-foreground">{t('scopeNote')}</p>
					</div>
					<DrawerFooter className={SHEET_FOOTER}>
						{subscription ? (
							<Button
								nativeButton={false}
								size="lg"
								render={
									// webcal:// hands the feed to Apple Calendar (and most desktop calendars) in one tap.
									<a href={subscription.feedUrl.replace(/^https?:/, 'webcal:')}>{t('subscribe')}</a>
								}
							/>
						) : (
							<Button
								type="button"
								size="lg"
								disabled={feed.busy || feed.loading}
								onClick={() => void feed.create()}
							>
								{feed.busy && <Spinner data-icon="inline-start" aria-hidden />}
								{t('create')}
							</Button>
						)}
					</DrawerFooter>
					{/* Inside the sheet, so a tap in the dialog does not count as a tap outside it. */}
					<ConfirmDialog
						open={feed.confirm !== null}
						onClose={() => feed.setConfirm(null)}
						onConfirm={() => {
							if (feed.confirm === 'rotate') void feed.rotate();
							else void feed.revoke();
						}}
						title={feed.confirm === 'rotate' ? t('rotateTitle') : t('revokeTitle')}
						description={feed.confirm === 'rotate' ? t('rotateBody') : t('revokeBody')}
						confirmLabel={feed.confirm === 'rotate' ? t('rotate') : t('revokeConfirm')}
						variant={feed.confirm === 'revoke' ? 'danger' : 'default'}
					/>
				</DrawerContent>
			</Drawer>
		</>
	);
}
