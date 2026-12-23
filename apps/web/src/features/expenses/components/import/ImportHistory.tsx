'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { SectionHead } from '@/components/wg/SectionHead';
import { useWg } from '@/components/wg/WgContextProvider';
import { apiFetch } from '@/core/infra/api-client';
import { cn } from '@/shared/lib/cn';
import { ImportUndo } from './ImportUndo';
import { formatImportDate } from './import-date';
import { SOURCE_GROUNDS, SourcePicture } from './SourcePicture';

interface PastImport {
	id: string;
	source: string;
	startedAt: string;
	inserted: number;
	importedByMemberId: string | null;
}

const SOURCE_KEYS = {
	splitwise_csv: 'splitwise',
	splid_csv: 'splid',
	tricount_csv: 'tricount',
	settleup_csv: 'settleup',
	ocr_screenshot: 'screenshot',
} as const;
const KINDS = Object.keys(SOURCE_KEYS) as (keyof typeof SOURCE_KEYS)[];

/** Earlier imports with their undo, for whoever ran them and for admins. */
export function ImportHistory() {
	const { wg, identity, members, isAdmin } = useWg();
	const t = useTranslations('expenses-import.history');
	const locale = useLocale();
	const [imports, setImports] = useState<PastImport[]>([]);
	const [loadFailed, setLoadFailed] = useState(false);
	const shareCode = wg.shareCode;
	const memberId = identity.memberId;

	// The list depends on the role (an admin sees every import), so a role change loads it again.
	// biome-ignore lint/correctness/useExhaustiveDependencies: isAdmin only triggers the reload
	useEffect(() => {
		let cancelled = false;
		void apiFetch<{ imports: PastImport[] }>(`/api/wg/${encodeURIComponent(shareCode)}/imports`, {
			memberId,
		}).then((res) => {
			if (cancelled) return;
			setLoadFailed(!res.ok);
			if (res.ok) setImports(res.data.imports);
		});
		return () => {
			cancelled = true;
		};
	}, [shareCode, memberId, isAdmin]);

	if (loadFailed && imports.length === 0) {
		return <p className="text-sm text-muted-foreground">{t('loadFailed')}</p>;
	}
	if (imports.length === 0) return null;
	return (
		<section aria-labelledby="import-history-heading" className="flex flex-col gap-2 pt-3">
			<SectionHead id="import-history-heading">{t('title')}</SectionHead>
			<ul className="flex flex-col">
				{imports.map((item) => {
					const author = members.find((member) => member.id === item.importedByMemberId)?.name;
					const kind = KINDS.find((known) => known === item.source);
					const source = t(kind ? SOURCE_KEYS[kind] : 'other');
					const date = formatImportDate(item.startedAt, locale, 'Europe/Berlin');
					return (
						<li
							key={item.id}
							className="flex min-h-16 min-w-0 flex-wrap items-center gap-x-3 gap-y-1 py-2"
						>
							{kind && (
								<span
									className={cn(
										'flex size-11 shrink-0 items-center justify-center rounded-lg',
										SOURCE_GROUNDS[kind],
									)}
								>
									<SourcePicture source={kind} height={28} />
								</span>
							)}
							<span className="flex min-w-[min(100%,6.5rem)] flex-1 flex-col">
								<span className="text-body font-semibold">{source}</span>
								<span className="text-meta text-balance text-muted-foreground">
									{t('entry', { count: item.inserted, date })}
								</span>
								{author && (
									<span className="text-meta text-muted-foreground">{t('by', { author })}</span>
								)}
							</span>
							{(isAdmin || item.importedByMemberId === memberId) && (
								<ImportUndo importId={item.id} description={t('description', { source, date })} />
							)}
						</li>
					);
				})}
			</ul>
		</section>
	);
}
