'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CheckIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/Toast';
import { ThingPhoto } from '@/components/ui/thing';
import { OfflineQueueSection } from '@/components/wg/settings/OfflineQueueSection';
import { Group, RowLink, TopicPhoto } from '@/components/wg/settings/rows';
import { exportErrorMessage } from '@/components/wg/settings/settings-errors';
import type { WgSummary } from '@/components/wg/WgContextProvider';
import { getLocalAccount, type SessionMember } from '@/core/auth/local-account';
import { NETWORK_ERROR_CODE } from '@/core/http/error-codes';
import { noteSessionExpiry, readApiErrorCode } from '@/core/infra/api-client';
import type { Locale } from '@/shared/i18n/locale';
import type { Message } from '@/shared/i18n/message';
import { useMessage } from '@/shared/i18n/message';
import type de from '@/shared/i18n/messages/de';
import { legalUrl } from '@/shared/lib/landing-url';
import { memberContextHeader } from '@/shared/lib/member-header';
import type { Thing } from '@/shared/things';

// Empty when the instance has no legal pages configured.
function legalRows(locale: Locale) {
	return (
		[
			[legalUrl('/impressum', locale), 'legal.imprint'],
			[legalUrl('/datenschutz', locale), 'legal.privacy'],
			[legalUrl('/agb', locale), 'legal.terms'],
		] as const
	).flatMap(([href, label]) => (href ? [{ href, label }] : []));
}

type ExportSectionKey = keyof (typeof de)['settings']['data']['sections'];

/** One exportable section as the export summary lists it; `key` is the CSV `section` parameter. */
interface ExportSectionOption {
	key: ExportSectionKey;
	count: number;
}

const SECTION_THINGS: Record<ExportSectionKey, Thing | null> = {
	members: 'keys',
	expenses: 'receipt',
	expensePayments: 'coins',
	recurringExpenses: 'bulb',
	shoppingItems: 'tote',
	chores: 'spray',
	choreCompletions: 'gloves',
	inventory: 'fridge',
	absences: 'suitcase',
	announcements: null,
	announcementComments: null,
	events: 'disco',
	chatMessages: 'coffeecup',
	auditEvents: 'drill',
};

interface DataTabProps {
	wg: WgSummary;
	identity: SessionMember;
	exportSummary: ExportSectionOption[];
	exportSummaryError: Message | null;
	/** False until the counts arrived: the summary then still holds placeholder zeros. */
	exportCountsLoaded: boolean;
}

export function DataTab({
	wg,
	identity,
	exportSummary,
	exportSummaryError,
	exportCountsLoaded,
}: DataTabProps) {
	const t = useTranslations('settings.data');
	const legal = legalRows(useLocale() as Locale);
	const m = useMessage();
	const toast = useToast();
	const encodedShareCode = encodeURIComponent(wg.shareCode);
	const [exportError, setExportError] = useState<string | null>(null);
	/** What is being downloaded, and what was downloaded last (its tile shows a check). */
	const [exportPending, setExportPending] = useState<ExportSectionKey | 'json' | null>(null);
	const [exported, setExported] = useState<ExportSectionKey | 'json' | null>(null);
	const exportPendingRef = useRef(false);
	const exportAbortRef = useRef<AbortController | null>(null);
	useEffect(() => () => exportAbortRef.current?.abort(), []);
	async function downloadExport(what: ExportSectionKey | 'json'): Promise<void> {
		if (exportPendingRef.current) return;
		exportPendingRef.current = true;
		setExportError(null);
		setExported(null);
		setExportPending(what);
		const abort = new AbortController();
		exportAbortRef.current = abort;
		const account = getLocalAccount();
		const isCurrent = () => !abort.signal.aborted && getLocalAccount() === account;
		try {
			const url =
				what === 'json'
					? `/api/wg/${encodedShareCode}/export`
					: `/api/wg/${encodedShareCode}/export?format=csv&section=${what}`;
			const res = await fetch(url, {
				headers: memberContextHeader(identity.memberId),
				signal: abort.signal,
			});
			if (!isCurrent()) return;
			noteSessionExpiry(res, account);
			if (!res.ok) {
				const code = await readApiErrorCode(res);
				if (isCurrent()) setExportError(m(exportErrorMessage(res.status, code || null)));
				return;
			}
			const blob = await res.blob();
			if (!isCurrent()) return;
			const href = window.URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = href;
			a.download = `${wg.shareCode}-${what === 'json' ? 'export.json' : `${what}.csv`}`;
			a.style.display = 'none';
			document.body.appendChild(a);
			a.click();
			a.remove();
			window.setTimeout(() => window.URL.revokeObjectURL(href), 0);
			setExported(what);
			toast.success(
				what === 'json' ? t('jsonStarted') : t('csvStarted', { label: t(`sections.${what}`) }),
			);
		} catch {
			if (isCurrent()) setExportError(m(exportErrorMessage(0, NETWORK_ERROR_CODE)));
		} finally {
			if (exportAbortRef.current === abort) exportAbortRef.current = null;
			exportPendingRef.current = false;
			setExportPending(null);
		}
	}

	return (
		<>
			<OfflineQueueSection shareCode={wg.shareCode} memberId={identity.memberId} />

			<Group title={t('exportTitle')}>
				<div className="@container relative flex min-h-42 flex-col items-start justify-between gap-6 overflow-hidden rounded-3xl bg-secondary p-5">
					<ThingPhoto
						thing="box"
						box={184}
						className="motion-safe:animate-story-thing thing-shadow absolute -right-10 -bottom-9 @max-[12rem]:hidden"
						style={{ '--turn': '-6deg' } as React.CSSProperties}
					/>
					<p className="relative max-w-[13.5rem] text-body font-medium">{t('exportHint')}</p>
					<div className="relative grid justify-items-start gap-2">
						<Button
							type="button"
							className="min-h-11"
							onClick={() => void downloadExport('json')}
							disabled={exportPending !== null}
							aria-label={exportPending === 'json' ? t('jsonPendingAria') : t('jsonAria')}
						>
							{exportPending === 'json' && <Spinner aria-hidden />}
							{t('json')}
						</Button>
						<span className="pl-1 text-xs text-muted-foreground">{t('jsonFormat')}</span>
					</div>
				</div>
				{exportError && (
					<Alert variant="destructive">
						<AlertTitle>{t('failedTitle')}</AlertTitle>
						<AlertDescription>{exportError}</AlertDescription>
					</Alert>
				)}
			</Group>

			<Group
				title={t('csvTitle')}
				hint={
					exportSummaryError ? t('summaryError', { error: m(exportSummaryError) }) : t('csvHint')
				}
			>
				<ul className="-mx-5 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
					{exportSummary.map(({ key, count }) => {
						const label = t(`sections.${key}`);
						const pending = exportPending === key;
						return (
							<li key={key} className="w-26 shrink-0 snap-start">
								<button
									type="button"
									disabled={exportPending !== null && !pending}
									aria-disabled={pending}
									aria-label={pending ? t('csvPendingAria', { label }) : t('csvAria', { label })}
									onClick={() => void downloadExport(key)}
									className="flex w-full flex-col gap-1.5 rounded-3xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-60 motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.94]"
								>
									<span className="relative flex size-26 items-center justify-center overflow-hidden rounded-3xl bg-secondary">
										<TopicPhoto thing={SECTION_THINGS[key]} box={94} />
										{(pending || exported === key) && (
											<span className="motion-safe:animate-story-check absolute right-1.5 bottom-1.5 flex size-7 items-center justify-center rounded-full bg-yellow text-on-yellow">
												{pending ? (
													<Spinner aria-hidden />
												) : (
													<CheckIcon className="size-4.5" strokeWidth={3} aria-hidden />
												)}
											</span>
										)}
									</span>
									<span className="text-meta font-semibold hyphens-auto [overflow-wrap:break-word]">
										{label}
									</span>
									{exportCountsLoaded && (
										<span className="-mt-1.5 text-meta text-muted-foreground">
											{t('entries', { count })}
										</span>
									)}
								</button>
							</li>
						);
					})}
				</ul>
			</Group>

			<Group title={t('importTitle')}>
				<RowLink
					href={`/wg/${encodedShareCode}/import`}
					lead={
						<span className="flex size-13 shrink-0 items-center justify-center">
							<ThingPhoto thing="receipt" box={56} />
						</span>
					}
					label={t('importExpenses')}
					detail={t('importHint')}
				/>
			</Group>

			{legal.length > 0 && (
				<Group title={t('legalTitle')}>
					<ul>
						{legal.map(({ href, label }) => (
							<li key={href}>
								<RowLink href={href} label={t(label)} external className="min-h-13" />
							</li>
						))}
					</ul>
				</Group>
			)}
		</>
	);
}
