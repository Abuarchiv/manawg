import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerFooter } from '@/components/ui/drawer';
import { SheetBar } from '@/components/wg/SheetBar';
import type { AddOutcome } from '@/features/shopping/hooks/use-shopping-add';
import type { ShoppingPastePlan, ShoppingPasteRow } from '@/features/shopping/shopping-paste';
import { type Message, useMessage } from '@/shared/i18n/message';

export type PastedList = { text: string; plan: ShoppingPastePlan };

type Row = ShoppingPasteRow & { checked: boolean };

/** The entries of a pasted list; nothing is saved before the button is tapped. */
export function ShoppingPasteSheet({
	paste,
	error,
	onAdd,
	onAsText,
	onClose,
}: {
	paste: PastedList | null;
	/** Why the last add failed. */
	error: Message | null;
	onAdd: (name: string, quantity: string | null) => Promise<AddOutcome>;
	onAsText: (text: string) => void;
	onClose: () => void;
}) {
	const t = useTranslations('shopping.paste');
	const tSheet = useTranslations('shopping.sheet');
	const render = useMessage();
	// Kept while the sheet slides away.
	const [shown, setShown] = useState<PastedList | null>(null);
	const [rows, setRows] = useState<Row[]>([]);
	const [saving, setSaving] = useState(false);
	const [failed, setFailed] = useState(false);
	if (paste && paste !== shown) {
		setShown(paste);
		setRows(paste.plan.rows.map((row) => ({ ...row, checked: true })));
		setFailed(false);
	}
	const chosen = rows.filter((row) => row.checked);

	/** One after the other: a refused entry stops, so it and the rest stay for another try. */
	async function confirm(): Promise<void> {
		setSaving(true);
		setFailed(false);
		for (const { name, quantity } of chosen) {
			if ((await onAdd(name, quantity)) === 'failed') {
				setFailed(true);
				setSaving(false);
				return;
			}
			setRows((current) => current.filter((row) => row.name !== name));
		}
		setSaving(false);
		onClose();
	}

	return (
		<Drawer
			open={paste !== null}
			showSwipeHandle={false}
			onOpenChange={(next) => {
				if (!next && !saving) onClose();
			}}
		>
			<DrawerContent>
				<SheetBar title={t('title')} />
				<div className="flex max-h-[55dvh] min-h-0 flex-col overflow-y-auto overscroll-contain px-5">
					{rows.map((row) => (
						<label key={row.name} className="flex min-h-11 shrink-0 items-center gap-3 py-1">
							<input
								type="checkbox"
								checked={row.checked}
								disabled={saving}
								onChange={(event) =>
									setRows((current) =>
										current.map((other) =>
											other.name === row.name ? { ...other, checked: event.target.checked } : other,
										),
									)
								}
								className="size-5 shrink-0 accent-brand"
							/>
							<span className="min-w-0 flex-1 text-sm [overflow-wrap:anywhere]">{row.name}</span>
							{row.quantity && (
								<span className="text-xs text-muted-foreground">{row.quantity}</span>
							)}
						</label>
					))}
					{shown && (
						<div className="shrink-0 text-xs text-muted-foreground [overflow-wrap:anywhere]">
							{shown.plan.rows.length === 0 ? (
								<p className="text-sm text-foreground">{t('nothingNew')}</p>
							) : (
								shown.plan.onList.length > 0 && (
									<p className="pt-2">{t('skipped', { names: shown.plan.onList.join(', ') })}</p>
								)
							)}
							{shown.plan.rest > 0 && (
								<p className="pt-2">{t('rest', { count: shown.plan.rest })}</p>
							)}
						</div>
					)}
				</div>
				<DrawerFooter className="pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
					{failed && error && (
						<Alert variant="destructive">
							<AlertDescription>{render(error)}</AlertDescription>
						</Alert>
					)}
					{/* Focusable while saving: a refused add must not drop the focus behind the dialog. */}
					<Button
						size="lg"
						className="data-disabled:opacity-50"
						disabled={saving || chosen.length === 0}
						focusableWhenDisabled={saving}
						onClick={() => void confirm()}
					>
						{saving ? tSheet('saving') : t('confirm', { count: chosen.length })}
					</Button>
					<Button variant="ghost" disabled={saving} onClick={() => shown && onAsText(shown.text)}>
						{t('asText')}
					</Button>
				</DrawerFooter>
			</DrawerContent>
		</Drawer>
	);
}
