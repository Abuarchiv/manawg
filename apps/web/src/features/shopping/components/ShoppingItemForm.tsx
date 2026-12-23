import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { type ComponentProps, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DrawerFooter } from '@/components/ui/drawer';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { DetailRow } from '@/components/wg/DetailRow';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SheetBar } from '@/components/wg/SheetBar';
import { useWg } from '@/components/wg/WgContextProvider';
import { useConfirmDelete } from '@/core/hooks/use-confirm-delete';
import { useShoppingEditForm } from '@/features/shopping/hooks/use-shopping-edit-form';
import { expensePrefillHref } from '@/features/shopping/shopping-view';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import type { MemberInfo } from '@/shared/lib/member-types';
import { flyPhoto } from '@/shared/lib/photo-flight';
import { NAME_MAX, QUANTITY_MAX } from './constants';
import { GroceryPhoto } from './GroceryPhoto';
import type { ShoppingRowProps } from './ShoppingItemRow';

function Field({
	label,
	className,
	...input
}: { label: string; id: string } & ComponentProps<typeof Input>) {
	return (
		<label
			htmlFor={input.id}
			className={cn(
				'flex min-w-0 cursor-text flex-col rounded-lg bg-secondary px-4 pt-2.5 pb-2 focus-within:ring-2 focus-within:ring-ring',
				className,
			)}
		>
			<span className="text-xs text-muted-foreground">{label}</span>
			<Input
				{...input}
				className="h-8 rounded-none border-0 bg-transparent px-0 font-semibold focus-visible:ring-0"
			/>
		</label>
	);
}

/**
 * Sheet of one item: its photo, name and amount to change right there, who added or bought it.
 * The black button does the next step for the item, or saves once something is different.
 */
export function ShoppingItemForm({
	item,
	adder,
	buyer,
	pending,
	queued,
	onToggle,
	onRemove,
	onEdit,
	removeError,
	shareCode,
	canRemove,
	onClose,
}: Omit<ShoppingRowProps, 'highlighted' | 'onToggle'> & {
	onToggle: () => void;
	onClose: () => void;
}) {
	const t = useTranslations('shopping.sheet');
	const render = useMessage();
	const { identity, members } = useWg();
	const isAdder = (member: { id: string }) => member.id === item.addedByMemberId;
	const form = useShoppingEditForm(item, onEdit, onClose);
	const deletion = useConfirmDelete();
	const confirming = deletion.confirmId === item.id;
	const confirmRef = useRef<HTMLDivElement>(null);
	// While a save runs the row already shows the new text, so compare with the item as it was opened.
	const [opened] = useState(item);
	const changed =
		form.name.trim() !== opened.name || form.quantity.trim() !== (opened.quantity ?? '');
	const bought = item.boughtAt !== null;
	const heroRef = useRef<HTMLDivElement>(null);
	const { id } = item;
	useLayoutEffect(
		() =>
			flyPhoto(
				document.getElementById(`shopping-${id}`)?.querySelector('img'),
				heroRef.current?.querySelector('img'),
			),
		[id],
	);

	// With large text the notice lies below the visible part of the sheet.
	useEffect(() => {
		if (confirming) confirmRef.current?.scrollIntoView({ block: 'nearest' });
	}, [confirming]);

	const person = (id: string | null, info: MemberInfo) => (
		<>
			<MemberAvatar name={info.name} size={26} />
			<span className="min-w-0 truncate">{id === identity.memberId ? t('you') : info.name}</span>
		</>
	);
	const toggle = () => {
		onClose();
		onToggle();
	};

	return (
		<form
			className="flex flex-col"
			aria-busy={form.saving}
			onSubmit={(event) => {
				event.preventDefault();
				void form.submit();
			}}
		>
			{/* The photo stands next to the close button instead of below an empty bar. */}
			<div className="relative z-10 -mb-14">
				<SheetBar title={<span className="sr-only">{opened.name}</span>} />
			</div>
			<div className="flex min-h-0 flex-col overflow-y-auto px-5 pt-3 pb-3">
				<div
					ref={heroRef}
					className="flex h-[min(11rem,24dvh)] shrink-0 items-center justify-center [&_img]:max-h-full"
				>
					<GroceryPhoto name={form.name.trim() || opened.name} box={176} />
				</div>
				<div className="mt-3 flex flex-col gap-2">
					<Field
						id={`shopping-${item.id}-name`}
						label={t('name')}
						value={form.name}
						onChange={(event) => form.setName(event.target.value)}
						maxLength={NAME_MAX}
						disabled={form.saving}
						enterKeyHint="next"
						required
						className="[&_input]:text-xl!"
					/>
					<Field
						id={`shopping-${item.id}-quantity`}
						label={t('quantity')}
						value={form.quantity}
						onChange={(event) => form.setQuantity(event.target.value)}
						maxLength={QUANTITY_MAX}
						disabled={form.saving}
						enterKeyHint="done"
					/>
				</div>
				<div className="mt-2 flex flex-col">
					<DetailRow label={t('addedBy')}>{person(item.addedByMemberId, adder)}</DetailRow>
					{bought && buyer && (
						<DetailRow label={t('boughtBy')}>{person(item.boughtByMemberId, buyer)}</DetailRow>
					)}
				</div>
				{form.error && (
					<Alert variant="destructive" className="mt-2">
						<AlertDescription>{render(form.error)}</AlertDescription>
					</Alert>
				)}
				{!canRemove && (
					<p className="mt-2 text-meta text-muted-foreground">
						{t('cannotRemove', { known: members.some(isAdder) ? 'yes' : 'no', name: adder.name })}
					</p>
				)}
				{confirming && (
					<Alert ref={confirmRef} className="mt-2">
						<AlertDescription>{t('removeConfirm', { name: item.name })}</AlertDescription>
					</Alert>
				)}
				{removeError && (
					<Alert variant="destructive" className="mt-2">
						<AlertDescription>{render(removeError)}</AlertDescription>
					</Alert>
				)}
			</div>
			{/* A pill at normal size; the fixed radius keeps the corners off a wrapped label. */}
			<DrawerFooter className="pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] *:rounded-[28px]">
				{changed ? (
					<Button type="submit" size="lg" disabled={form.saving || form.name.trim().length === 0}>
						{form.saving && <Spinner aria-hidden />}
						{form.saving ? t('saving') : t('save')}
					</Button>
				) : bought ? (
					<>
						<Button
							type="button"
							variant="secondary"
							size="lg"
							disabled={pending || queued}
							onClick={toggle}
						>
							{t('reopen')}
						</Button>
						<Button
							size="lg"
							nativeButton={false}
							render={
								<Link
									href={expensePrefillHref(shareCode, {
										desc: item.name,
										categoryHint: 'groceries',
										source: 'shopping',
										...(item.boughtByMemberId ? { paidBy: item.boughtByMemberId } : {}),
									})}
								/>
							}
						>
							{t('addAsExpense')}
						</Button>
					</>
				) : (
					<Button type="button" size="lg" disabled={pending || queued} onClick={toggle}>
						{t('markBought')}
					</Button>
				)}
				{canRemove && (
					<Button
						type="button"
						variant={confirming ? 'destructive' : 'ghost'}
						disabled={pending}
						className={cn('min-h-11', !confirming && 'text-destructive-text')}
						aria-label={t(confirming ? 'removeFinalAria' : 'removeAria', { name: item.name })}
						onClick={() => {
							if (!deletion.request(item.id)) return;
							deletion.cancel();
							onRemove(item.id, item.name);
						}}
					>
						{t(confirming ? 'removeFinal' : 'remove')}
					</Button>
				)}
			</DrawerFooter>
		</form>
	);
}
