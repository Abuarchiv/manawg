import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { NAME_MAX, QUANTITY_MAX } from '@/features/shopping/components/constants';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';
import { ActionRow } from '~/components/action-row';
import { ExpenseSheet, SheetFallback, useCloseSheet } from '~/components/expense-sheet';
import { useSnackbar } from '~/components/snackbar';
import { Button, Field } from '~/components/ui';
import { errorFeedback, successFeedback } from '~/lib/haptics';
import { useHiddenMembers, useShownText } from '~/lib/hidden-members';
import { useT } from '~/lib/i18n';
import { openReport } from '~/lib/open-report';
import { useMembers, useShopping } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useShoppingOutbox } from '~/lib/shopping-outbox';
import { useIsOpen } from '~/lib/use-is-open';
import { useShoppingActions } from '~/lib/use-shopping-actions';

/** An item of the shopping list: its name and amount to change, and the way to take it off. */
export default function ItemSheet() {
	const { id } = useLocalSearchParams<{ id: string }>();
	const t = useT();
	const shopping = useShopping();
	const shownText = useShownText();
	// An item opened before it reached the server has an id of its own by now.
	const { firstIds } = useShoppingOutbox(useFlat().memberId);
	const found = shopping.data?.items.find((item) => item.id === id || firstIds.get(item.id) === id);
	// Stays on the sheet while it slides away after the item has left the list.
	const [shown, setShown] = useState(found);
	if (found && found !== shown) setShown(found);
	const item = found ?? shown;
	return (
		<ExpenseSheet title={item ? shownText(item.addedByMemberId, item.name) : t('native.shopping')}>
			{item ? (
				<Item item={item} />
			) : (
				<SheetFallback
					queries={[shopping]}
					lead={{ key: 'shopping.load.list' }}
					gone="shopping.toggle.itemGone"
				/>
			)}
		</ExpenseSheet>
	);
}

function Item({ item }: { item: ShoppingItem }) {
	const t = useT();
	const flat = useFlat();
	const close = useCloseSheet('/shopping');
	const isAdmin = useMembers().data?.viewerIsAdmin === true;
	const isOwn = item.addedByMemberId === flat.memberId;
	const isHidden = useHiddenMembers().hidden.has(item.addedByMemberId);
	const { remove } = useShoppingActions();
	return (
		<>
			{/* The form would show the text that is hidden here. */}
			{isHidden ? null : <ItemForm item={item} />}
			<View>
				{isOwn ? null : (
					<ActionRow title={t('native.report')} onPress={() => openReport('shopping', item.id)} />
				)}
				{isOwn || isAdmin ? (
					<ActionRow
						title={t('native.remove')}
						destructive
						onPress={() => {
							close();
							void remove(item);
						}}
					/>
				) : null}
			</View>
		</>
	);
}

function ItemForm({ item }: { item: ShoppingItem }) {
	const t = useT();
	const close = useCloseSheet('/shopping');
	const show = useSnackbar();
	const isOpen = useIsOpen();
	const { change } = useShoppingActions();
	// The version the form was opened on, so the server can tell that someone else changed the item
	// meanwhile; after that refusal it is the current one, and what was entered stays.
	const [base, setBase] = useState(item);
	const [name, setName] = useState(item.name);
	const [quantity, setQuantity] = useState(item.quantity ?? '');
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<{ field: 'name' | 'form'; text: string } | null>(null);

	async function save() {
		const next = { name: name.trim(), quantity: quantity.trim() || null };
		show(null);
		if (!next.name) return setError({ field: 'name', text: t('shopping.edit.nameEmpty') });
		if (next.name === base.name && next.quantity === base.quantity) return close();
		setBusy(true);
		setError(null);
		const refused = await change(base, next);
		if (refused === null) {
			successFeedback();
			return close();
		}
		errorFeedback();
		const { field, text, latest } = refused;
		if (!isOpen()) return show({ text });
		if (latest) {
			if (name === base.name) setName(latest.name);
			if (quantity === (base.quantity ?? '')) setQuantity(latest.quantity ?? '');
			setBase(latest);
		}
		setError({ field, text });
		setBusy(false);
	}

	return (
		<View style={{ gap: 12 }}>
			<Field
				label={t('shopping.sheet.name')}
				value={name}
				onChangeText={(text) => {
					setName(text);
					setError(null);
				}}
				maxLength={NAME_MAX}
				returnKeyType="done"
				onSubmitEditing={() => void save()}
				error={error?.field === 'name' ? error.text : null}
			/>
			<Field
				label={t('shopping.sheet.quantity')}
				value={quantity}
				onChangeText={(text) => {
					setQuantity(text);
					setError(null);
				}}
				maxLength={QUANTITY_MAX}
				returnKeyType="done"
				onSubmitEditing={() => void save()}
				error={error?.field === 'form' ? error.text : null}
			/>
			<Button
				size="large"
				label={t('shopping.sheet.save')}
				busy={busy}
				onPress={() => void save()}
			/>
		</View>
	);
}
