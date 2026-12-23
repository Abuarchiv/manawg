'use client';

import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { PlusIcon } from '@/components/ui/icons';
import { LoadErrorBanner } from '@/components/wg/LoadErrorBanner';
import { StageSheet } from '@/components/wg/Stage';
import { SubNav } from '@/components/wg/SubNav';
import { ThumbAction } from '@/components/wg/ThumbAction';
import { useWg } from '@/components/wg/WgContextProvider';
import { InventoryList } from '@/features/inventory/components/InventoryList';
import { ListSkeleton } from '@/features/inventory/components/ListSkeleton';
import { SuppliesStage } from '@/features/inventory/components/SuppliesStage';
import { useInventoryPage } from '@/features/inventory/hooks/use-inventory-page';
import { useShoppingMarks } from './_hooks/use-shopping-marks';

/** Delay before the deep-linked item is scrolled into view, so the list has laid out. */
const SCROLL_DELAY_MS = 80;
/** How long the ring stays around the item reached via link. */
const HIGHLIGHT_MS = 3000;

export default function SuppliesPage() {
	const t = useTranslations('inventory.page');
	const tCommon = useTranslations('common');
	const { wg, identity } = useWg();
	const { items, initialLoading, loadError, addOpen, setAddOpen, load, onChanged } =
		useInventoryPage(wg.shareCode, identity.memberId);

	// Deep link from the notification (?highlight=<id>): scroll to the center once, show the ring briefly.
	const targetId = useSearchParams().get('highlight');
	const [highlightedId, setHighlightedId] = useState<string | null>(null);
	const targetFound = targetId !== null && items.some((item) => item.id === targetId);
	useEffect(() => {
		if (!targetId || !targetFound) return;
		setHighlightedId(targetId);
		const scrollTimer = window.setTimeout(() => {
			document.getElementById(`inventory-${targetId}`)?.scrollIntoView({ block: 'center' });
		}, SCROLL_DELAY_MS);
		const clearTimer = window.setTimeout(() => setHighlightedId(null), HIGHLIGHT_MS);
		return () => {
			window.clearTimeout(scrollTimer);
			window.clearTimeout(clearTimer);
		};
	}, [targetId, targetFound]);

	const shopping = useShoppingMarks(wg.shareCode, identity.memberId, items);
	const marks = { ...shopping, href: `/wg/${encodeURIComponent(wg.shareCode)}/shopping` };

	return (
		<div data-household-content>
			{/* The header already names the page; title and count stay for screen readers. */}
			<header className="sr-only">
				<h1 tabIndex={-1}>{t('title')}</h1>
				<p aria-live="polite" aria-atomic="true">
					{initialLoading && items.length === 0
						? tCommon('loading')
						: loadError && items.length === 0
							? t('unavailable')
							: items.length === 0
								? null
								: t('count', { count: items.length })}
				</p>
			</header>
			<SuppliesStage
				items={items}
				loading={initialLoading && items.length === 0}
				failed={Boolean(loadError) && items.length === 0}
			/>
			<StageSheet className="gap-4 pt-3.5">
				<SubNav />
				{loadError && (
					<LoadErrorBanner
						message={loadError}
						onRetry={() => void load(false)}
						busy={initialLoading}
						retryLabel={t('reload')}
					/>
				)}

				{initialLoading && items.length === 0 ? (
					<ListSkeleton />
				) : loadError && items.length === 0 ? null : (
					<InventoryList
						items={items}
						shareCode={wg.shareCode}
						memberId={identity.memberId}
						marks={marks}
						onChanged={onChanged}
						addOpen={addOpen}
						onAddOpenChange={setAddOpen}
						highlightedId={highlightedId}
					/>
				)}
			</StageSheet>
			{(items.length > 0 || !(initialLoading || loadError)) && (
				<ThumbAction>
					<Button type="button" onClick={() => setAddOpen(true)}>
						<PlusIcon aria-hidden />
						{t('add')}
					</Button>
				</ThumbAction>
			)}
		</div>
	);
}
