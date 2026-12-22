import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';
import { EmptyState, Screen, Section } from '~/components/screen';
import { Card, Icon, Row, Typography } from '~/components/ui';
import { useT } from '~/lib/i18n';
import { type Member, useMembers, useShopping } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { RADIUS, TOUCH, useColors } from '~/lib/theme';
import { isPendingItem, useShoppingActions } from '~/lib/use-shopping-actions';

const BOUGHT_PREVIEW = 20;

export default function Shopping() {
	const t = useT();
	const flat = useFlat();
	const shopping = useShopping();
	const members = useMembers();
	const { add, toggle, remove, busyIds } = useShoppingActions();
	const items = shopping.data?.items ?? [];
	const open = items.filter((item) => !item.boughtAt);
	const bought = items
		.filter((item) => item.boughtAt)
		.sort((a, b) => Date.parse(b.boughtAt ?? '') - Date.parse(a.boughtAt ?? ''));

	const rows = (list: ShoppingItem[]) => (
		<Card>
			{list.map((item, index) => (
				<ItemRow
					key={item.id}
					item={item}
					first={index === 0}
					busy={busyIds.has(item.id) || isPendingItem(item)}
					members={members.data?.members ?? []}
					removable={item.addedByMemberId === flat.memberId || members.data?.viewerIsAdmin === true}
					onToggle={() => void toggle(item)}
					onRemove={() => void remove(item)}
				/>
			))}
		</Card>
	);

	return (
		<KeyboardAvoidingView
			style={{ flex: 1 }}
			behavior={Platform.OS === 'ios' ? 'padding' : undefined}
		>
			<Screen
				title={t('shopping.page.title')}
				queries={[shopping]}
				loadError={{ key: 'shopping.load.list' }}
				action={
					open.length > 0 ? (
						<Typography variant="meta" color="mutedForeground">
							{t('shopping.page.openCount', { count: open.length })}
						</Typography>
					) : null
				}
			>
				{() => (
					<>
						<AddBar onAdd={add} />
						{open.length > 0 ? (
							rows(open)
						) : (
							<EmptyState
								title={
									bought.length > 0 ? t('shopping.list.allBought') : t('shopping.page.emptyTitle')
								}
							/>
						)}
						{bought.length > 0 ? (
							<Section title={t('shopping.list.done', { count: bought.length })}>
								{rows(bought.slice(0, BOUGHT_PREVIEW))}
							</Section>
						) : null}
					</>
				)}
			</Screen>
		</KeyboardAvoidingView>
	);
}

function AddBar({ onAdd }: { onAdd: (text: string) => Promise<boolean> }) {
	const t = useT();
	const colors = useColors();
	const [text, setText] = useState('');

	async function submit() {
		const value = text.trim();
		if (!value) return;
		// Cleared at once so the next item can be typed while this one is saved.
		setText('');
		if (!(await onAdd(value))) setText((current) => current || value);
	}

	return (
		<View style={{ flexDirection: 'row', gap: 8 }}>
			<TextInput
				accessibilityLabel={t('shopping.addBar.nameAria')}
				placeholder={t('shopping.addBar.placeholder')}
				placeholderTextColor={colors.mutedForeground}
				value={text}
				onChangeText={setText}
				onSubmitEditing={() => void submit()}
				submitBehavior="submit"
				returnKeyType="done"
				maxLength={160}
				style={{
					flex: 1,
					minWidth: 0,
					minHeight: TOUCH + 4,
					borderWidth: 1,
					borderRadius: RADIUS.control,
					borderColor: colors.input,
					backgroundColor: colors.card,
					color: colors.foreground,
					paddingHorizontal: 12,
					fontSize: 16,
				}}
			/>
			<Pressable
				accessibilityRole="button"
				accessibilityLabel={t('shopping.addBar.addAria')}
				onPress={() => void submit()}
				style={{
					width: TOUCH + 4,
					height: TOUCH + 4,
					borderRadius: RADIUS.control,
					alignItems: 'center',
					justifyContent: 'center',
					backgroundColor: colors.primary,
				}}
			>
				<Icon name={{ ios: 'plus', android: 'add', web: 'add' }} color="primaryForeground" />
			</Pressable>
		</View>
	);
}

function ItemRow({
	item,
	first,
	busy,
	members,
	removable,
	onToggle,
	onRemove,
}: {
	item: ShoppingItem;
	first: boolean;
	busy: boolean;
	members: Member[];
	removable: boolean;
	onToggle: () => void;
	onRemove: () => void;
}) {
	const t = useT();
	const flat = useFlat();
	const colors = useColors();
	const bought = item.boughtAt !== null;
	const personId = bought ? item.boughtByMemberId : item.addedByMemberId;
	const who = personId === flat.memberId ? 'self' : 'other';
	const name = members.find((member) => member.id === personId)?.name ?? t('common.unknownPerson');
	const detail = t(bought ? 'shopping.row.boughtBy' : 'shopping.row.addedByShort', { who, name });
	const canRemove = removable && !busy;
	// Letting go after a swipe can still count as a press; it must not check the item off.
	const swiped = useRef(false);
	// The red area is painted only while the row moves, or it would shine through the card's corners.
	const [actionVisible, setActionVisible] = useState(false);

	const row = (
		<Pressable
			accessibilityRole="checkbox"
			accessibilityState={{ checked: bought, busy }}
			accessibilityLabel={[item.name, item.quantity, detail].filter(Boolean).join(', ')}
			accessibilityActions={canRemove ? [{ name: 'delete', label: t('native.remove') }] : []}
			onAccessibilityAction={onRemove}
			disabled={busy}
			onPressIn={() => {
				swiped.current = false;
			}}
			onPress={() => {
				if (!swiped.current) onToggle();
			}}
			style={{ backgroundColor: colors.card }}
		>
			<Row first={first}>
				<Icon
					name={
						bought
							? { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }
							: { ios: 'circle', android: 'radio_button_unchecked', web: 'radio_button_unchecked' }
					}
					size={24}
					color={bought ? 'mutedForeground' : 'foreground'}
				/>
				<View style={{ flex: 1 }}>
					<Typography
						color={bought ? 'mutedForeground' : 'foreground'}
						style={bought ? { textDecorationLine: 'line-through' } : null}
					>
						{item.name}
					</Typography>
					<Typography variant="meta" color="mutedForeground">
						{detail}
					</Typography>
				</View>
				{item.quantity ? (
					<Typography variant="amount" color="mutedForeground">
						{item.quantity}
					</Typography>
				) : null}
			</Row>
		</Pressable>
	);

	if (!canRemove) return row;
	return (
		<Swipeable
			friction={2}
			rightThreshold={40}
			onSwipeableOpenStartDrag={() => {
				swiped.current = true;
				setActionVisible(true);
			}}
			onSwipeableClose={() => setActionVisible(false)}
			renderRightActions={() => (
				// Screen readers use the row's own delete action, not the button hidden behind it.
				<Pressable
					accessibilityElementsHidden
					importantForAccessibility="no-hide-descendants"
					onPress={onRemove}
					style={{
						justifyContent: 'center',
						paddingHorizontal: 20,
						backgroundColor: actionVisible ? colors.destructive : 'transparent',
					}}
				>
					<Typography variant="meta" style={{ color: '#ffffff', fontWeight: '600' }}>
						{t('native.remove')}
					</Typography>
				</Pressable>
			)}
		>
			{row}
		</Swipeable>
	);
}
