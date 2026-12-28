import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useLayoutEffect, useRef, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DrawerFooter } from '@/components/ui/drawer';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreIcon, TrashIcon } from '@/components/ui/icons';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { DetailRow } from '@/components/wg/DetailRow';
import { LEAD_BOX } from '@/components/wg/lead-card';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SheetBar } from '@/components/wg/SheetBar';
import { SubmitButton } from '@/components/wg/SubmitButton';
import { useWg } from '@/components/wg/WgContextProvider';
import { useShoppingEditForm } from '@/features/shopping/hooks/use-shopping-edit-form';
import { expensePrefillHref } from '@/features/shopping/shopping-view';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import type { MemberInfo } from '@/shared/lib/member-types';
import { flyPhoto } from '@/shared/lib/photo-flight';
import { NAME_MAX, QUANTITY_MAX } from './constants';
import { GroceryPhoto } from './GroceryPhoto';
import type { ShoppingRowProps } from './ShoppingItemTile';

const FIELD =
	'flex min-w-0 cursor-text flex-col rounded-lg bg-secondary px-4 pt-2.5 pb-2 focus-within:ring-2 focus-within:ring-ring';
const FIELD_INPUT = 'rounded-none border-0 bg-transparent px-0 font-semibold focus-visible:ring-0';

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
	const tReceipt = useTranslations('shopping.receipt');
	const render = useMessage();
	const { identity, members } = useWg();
	const isAdder = (member: { id: string }) => member.id === item.addedByMemberId;
	const form = useShoppingEditForm(item, onEdit, onClose);
	const [confirming, setConfirming] = useState(false);
	const [removing, setRemoving] = useState(false);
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

	const person = (id: string | null, info: MemberInfo) => (
		<>
			<MemberAvatar name={info.name} size={32} />
			<span className="min-w-0 truncate">{id === identity.memberId ? t('you') : info.name}</span>
		</>
	);
	const toggle = () => {
		onClose();
		onToggle();
	};
	const remove = async () => {
		setRemoving(true);
		await onRemove(item.id, item.name);
		setRemoving(false);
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
				<SheetBar
					title={<span className="sr-only">{opened.name}</span>}
					action={
						canRemove && (
							<DropdownMenu>
								<DropdownMenuTrigger
									render={
										<Button
											variant="secondary"
											size="icon"
											aria-label={t('menuAria', { name: opened.name })}
										/>
									}
								>
									<MoreIcon aria-hidden />
								</DropdownMenuTrigger>
								<DropdownMenuContent align="end" className="w-56 max-w-(--available-width)">
									<DropdownMenuItem
										variant="destructive"
										disabled={pending}
										onClick={() => setConfirming(true)}
									>
										<TrashIcon aria-hidden />
										{t('remove')}
									</DropdownMenuItem>
								</DropdownMenuContent>
							</DropdownMenu>
						)
					}
				/>
			</div>
			<div className="flex min-h-0 scroll-pb-4 flex-col overflow-y-auto px-5 pt-3 pb-4">
				<div
					ref={heroRef}
					className="flex h-[min(7.25rem,26dvh)] shrink-0 items-center justify-center [&_img]:max-h-full"
				>
					<GroceryPhoto name={form.name.trim() || opened.name} box={LEAD_BOX} />
				</div>
				<div className="mt-3 flex flex-col gap-2">
					<label htmlFor={`shopping-${item.id}-name`} className={FIELD}>
						<span className="text-xs text-muted-foreground">{t('name')}</span>
						{/* Grows with a long name, but stays one line of text. */}
						<Textarea
							id={`shopping-${item.id}-name`}
							// The label around it would also read out the text of the field.
							aria-label={t('name')}
							rows={1}
							value={form.name}
							onChange={(event) => form.setName(event.target.value.replace(/\s*\n\s*/g, ' '))}
							onKeyDown={(event) => {
								if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
								event.preventDefault();
								event.currentTarget.form?.requestSubmit();
							}}
							maxLength={NAME_MAX}
							disabled={form.saving}
							enterKeyHint="done"
							required
							className={cn(FIELD_INPUT, 'min-h-8 resize-none py-0.5 text-xl')}
						/>
					</label>
					<label htmlFor={`shopping-${item.id}-quantity`} className={FIELD}>
						<span className="text-xs text-muted-foreground">{t('quantity')}</span>
						<Input
							id={`shopping-${item.id}-quantity`}
							value={form.quantity}
							onChange={(event) => form.setQuantity(event.target.value)}
							maxLength={QUANTITY_MAX}
							disabled={form.saving}
							enterKeyHint="done"
							className={cn(FIELD_INPUT, 'h-8')}
						/>
					</label>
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
				{removeError && (
					<Alert variant="destructive" className="mt-2">
						<AlertDescription>{render(removeError)}</AlertDescription>
					</Alert>
				)}
			</div>
			{/* A pill at normal size; the fixed radius keeps the corners off a wrapped label. */}
			<DrawerFooter className="pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] *:rounded-[28px]">
				{removing ? (
					<Button type="button" size="lg" disabled aria-busy>
						<Spinner data-icon="inline-start" aria-hidden />
						{t('removing')}
					</Button>
				) : changed ? (
					<SubmitButton missing={form.name.trim() ? null : 'name'} pending={form.saving}>
						{t('save')}
					</SubmitButton>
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
							{tReceipt('cta')}
						</Button>
					</>
				) : (
					<Button type="button" size="lg" disabled={pending || queued} onClick={toggle}>
						{t('markBought')}
					</Button>
				)}
			</DrawerFooter>
			<ConfirmDialog
				open={confirming}
				onClose={() => setConfirming(false)}
				onConfirm={() => void remove()}
				title={t('removeTitle', { name: item.name })}
				description={t('removeBody')}
				confirmLabel={t('removeConfirm')}
				variant="danger"
			/>
		</form>
	);
}
