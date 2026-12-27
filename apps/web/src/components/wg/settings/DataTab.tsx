'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CheckIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/Toast';
import { ThingTile } from '@/components/ui/thing';
import { Fold } from '@/components/wg/Fold';
import { LEAD_CARD, LEAD_WORDS, LeadPhoto } from '@/components/wg/lead-card';
import { OfflineQueueSection } from '@/components/wg/settings/OfflineQueueSection';
import { Group, RowLink, TopicPhoto } from '@/components/wg/settings/rows';
import { exportErrorMessage } from '@/components/wg/settings/settings-errors';
import { CARD_PICTURE, CARD_ROW, CARD_WIDTH } from '@/components/wg/ThingCard';
import type { WgSummary } from '@/components/wg/WgContextProvider';
import { getLocalAccount, type SessionMember } from '@/core/auth/local-account';
import { NETWORK_ERROR_CODE } from '@/core/http/error-codes';
import { noteSessionExpiry, readApiErrorCode } from '@/core/infra/api-client';
import type { Locale } from '@/shared/i18n/locale';
import type { Message } from '@/shared/i18n/message';
import { useMessage } from '@/shared/i18n/message';
import type de from '@/shared/i18n/messages/de';
import { cn } from '@/shared/lib/cn';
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
	chatMessages: 'coffee',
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
				<div className={cn(LEAD_CARD, 'items-start justify-between gap-4')}>
					<LeadPhoto thing="box" />
					<p className={cn(LEAD_WORDS, 'text-body')}>{t('exportHint')}</p>
					<div className="relative grid justify-items-start gap-2">
						<Button
							type="button"
							onClick={() => void downloadExport('json')}
							disabled={exportPending !== null}
							aria-label={exportPending === 'json' ? t('jsonPendingAria') : t('jsonAria')}
						>
							{exportPending === 'json' && <Spinner aria-hidden />}
							{t('json')}
						</Button>
						<span className="text-meta text-muted-foreground">{t('jsonFormat')}</span>
					</div>
				</div>
				{exportError && (
					<Alert variant="destructive">
						<AlertTitle>{t('failedTitle')}</AlertTitle>
						<AlertDescription>{exportError}</AlertDescription>
					</Alert>
				)}
			</Group>

			{exportSummaryError && (
				<p className="text-meta text-balance text-muted-foreground">
					{t('summaryError', { error: m(exportSummaryError) })}
				</p>
			)}
			<Fold title={t('csvTitle')} aside={exportSummary.length}>
				<ul className={CARD_ROW}>
					{exportSummary.map(({ key, count }) => {
						const label = t(`sections.${key}`);
						const pending = exportPending === key;
						return (
							<li key={key} className={CARD_WIDTH}>
								<button
									type="button"
									tabIndex={0}
									disabled={exportPending !== null && !pending}
									aria-disabled={pending}
									aria-label={pending ? t('csvPendingAria', { label }) : t('csvAria', { label })}
									onClick={() => void downloadExport(key)}
									className="flex w-full flex-col gap-1.5 rounded-2xl text-center outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-60 motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.94]"
								>
									<span
										className={cn(
											CARD_PICTURE,
											'relative flex items-center justify-center overflow-hidden',
										)}
									>
										<TopicPhoto thing={SECTION_THINGS[key]} box={96} />
										{(pending || exported === key) && (
											<span className="motion-safe:animate-story-check absolute right-1.5 bottom-1.5 flex size-7 items-center justify-center rounded-full bg-brand text-on-brand">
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
			</Fold>

			<Group title={t('importTitle')}>
				<RowLink
					href={`/wg/${encodedShareCode}/import`}
					lead={<ThingTile thing="receipt" size={48} />}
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
