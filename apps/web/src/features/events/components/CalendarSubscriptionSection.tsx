'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter } from '@/components/ui/drawer';
import { CheckIcon, ChevronRightIcon } from '@/components/ui/icons';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { CalendarLeaf } from '@/components/wg/CalendarLeaf';
import { SheetBar } from '@/components/wg/SheetBar';
import { SHEET_FOOTER } from '@/features/events/components/EventStage';
import { useCalendarSubscription } from '@/features/events/hooks/use-calendar-subscription';
import { cn } from '@/shared/lib/cn';

const ACTION_ROW =
	'flex min-h-12 w-full items-center gap-3 rounded-lg text-left text-body font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-muted-foreground';

function Guide({ title, children }: { title: string; children: ReactNode }) {
	return (
		<div>
			<p className="font-semibold">{title}</p>
			<p className="text-muted-foreground">{children}</p>
		</div>
	);
}

/** One quiet button at the end of the calendar; everything about the subscription is in its sheet. */
export function CalendarSubscriptionSection({ encodedShareCode }: { encodedShareCode: string }) {
	const t = useTranslations('events.subscription');
	const tCommon = useTranslations('common');
	const feed = useCalendarSubscription(encodedShareCode);
	const { subscription } = feed;
	const [open, setOpen] = useState(false);

	return (
		<>
			<Button
				type="button"
				variant="secondary"
				className="self-start"
				onClick={() => setOpen(true)}
			>
				{t('summary')}
			</Button>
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
									<CheckIcon className="size-4.5 shrink-0" aria-hidden />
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
										{t('open')}
									</a>
									<button
										type="button"
										tabIndex={0}
										disabled={feed.busy}
										onClick={() => feed.setConfirm('rotate')}
										className={ACTION_ROW}
									>
										{t('rotate')}
									</button>
									<button
										type="button"
										tabIndex={0}
										disabled={feed.busy}
										onClick={() => feed.setConfirm('revoke')}
										className={ACTION_ROW}
									>
										{t('revoke')}
									</button>
									<details className="group/guide">
										<summary
											className={cn(ACTION_ROW, 'list-none [&::-webkit-details-marker]:hidden')}
										>
											{t('manual')}
											<ChevronRightIcon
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
						<p className={cn('text-meta text-muted-foreground', !subscription && 'text-center')}>
							{t('scopeNote')}
						</p>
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
