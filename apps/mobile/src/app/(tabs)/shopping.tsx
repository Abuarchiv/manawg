import { useState } from 'react';
import { KeyboardAvoidingView, StyleSheet, TextInput, View } from 'react-native';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';
import { Glyph } from '~/components/glyph';
import { EmptyState, Screen, Section } from '~/components/screen';
import { ShoppingRow } from '~/components/shopping-row';
import { AddButton, Card, Tappable, Typography } from '~/components/ui';
import { type NativeKey, useT } from '~/lib/i18n';
import { AISLE_GLYPHS, AISLES, type Aisle, shoppingAisle } from '~/lib/item-glyph';
import { useMembers, useShopping } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { FONT, TOUCH, useColors } from '~/lib/theme';
import { isPendingItem, useShoppingActions } from '~/lib/use-shopping-actions';

const BOUGHT_PREVIEW = 20;

const AISLE_NAMES: Record<Aisle, NativeKey> = {
	produce: 'native.aisleProduce',
	bakery: 'native.aisleBakery',
	chilled: 'native.aisleChilled',
	meat: 'native.aisleMeat',
	frozen: 'native.aisleFrozen',
	drinks: 'native.aisleDrinks',
	household: 'native.aisleHousehold',
	other: 'native.aisleOther',
};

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

	const rows = (list: ShoppingItem[]) =>
		list.map((item, index) => (
			<ShoppingRow
				key={item.id}
				item={item}
				first={index === 0}
				busy={busyIds.has(item.id) || isPendingItem(item)}
				removable={item.addedByMemberId === flat.memberId || members.data?.viewerIsAdmin === true}
				onToggle={() => void toggle(item)}
				onRemove={() => void remove(item)}
			/>
		));

	return (
		<KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
			<Screen
				title={t('shopping.page.title')}
				queries={[shopping]}
				loadError={{ key: 'shopping.load.list' }}
				header={<AddBar onAdd={add} />}
			>
				{() => (
					<>
						{open.length > 0 ? (
							<Card style={{ paddingBottom: 6 }}>
								{AISLES.map((aisle) => {
									const list = open.filter((item) => shoppingAisle(item.name) === aisle);
									return list.length > 0 ? (
										<View key={aisle}>
											<AisleHeading aisle={aisle} />
											{rows(list)}
										</View>
									) : null;
								})}
							</Card>
						) : (
							<EmptyState title={t('native.shoppingEmpty')} hint={t('native.shoppingEmptyHint')}>
								<Suggestions onAdd={add} />
							</EmptyState>
						)}
						{bought.length > 0 ? (
							<Section title={t('shopping.list.done', { count: bought.length })}>
								<Card>{rows(bought.slice(0, BOUGHT_PREVIEW))}</Card>
							</Section>
						) : null}
					</>
				)}
			</Screen>
		</KeyboardAvoidingView>
	);
}

function AisleHeading({ aisle }: { aisle: Aisle }) {
	const t = useT();
	const colors = useColors();
	return (
		<View style={styles.aisle}>
			<Glyph name={AISLE_GLYPHS[aisle]} size={18} color={colors.mutedForeground} />
			<Typography
				variant="meta"
				color="mutedForeground"
				accessibilityRole="header"
				style={{ fontFamily: FONT.semibold }}
			>
				{t(AISLE_NAMES[aisle])}
			</Typography>
		</View>
	);
}

function Suggestions({ onAdd }: { onAdd: (text: string) => Promise<boolean> }) {
	const t = useT();
	const colors = useColors();
	return (
		<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
			{t('native.suggestions')
				.split(', ')
				.map((name) => (
					<Tappable
						key={name}
						accessibilityRole="button"
						accessibilityLabel={`${t('shopping.addBar.addAria')}: ${name}`}
						onPress={() => void onAdd(name)}
						style={[styles.suggestion, { backgroundColor: colors.card }]}
					>
						<Glyph name="plus" size={16} color={colors.foreground} />
						<Typography variant="strong">{name}</Typography>
					</Tappable>
				))}
		</View>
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
		<View style={[styles.addBar, { backgroundColor: colors.card }]}>
			<TextInput
				accessibilityLabel={t('shopping.addBar.nameAria')}
				placeholder={t('shopping.addBar.placeholder')}
				placeholderTextColor={colors.mutedForeground}
				selectionColor={colors.foreground}
				value={text}
				onChangeText={setText}
				onSubmitEditing={() => void submit()}
				submitBehavior="submit"
				returnKeyType="done"
				maxLength={160}
				style={[styles.input, { color: colors.foreground }]}
			/>
			<AddButton label={t('shopping.addBar.addAria')} onPress={() => void submit()} />
		</View>
	);
}

const styles = StyleSheet.create({
	addBar: {
		flexDirection: 'row',
		alignItems: 'center',
		padding: 4,
		borderRadius: 26,
	},
	input: {
		flex: 1,
		minWidth: 0,
		minHeight: TOUCH,
		paddingHorizontal: 16,
		fontFamily: FONT.regular,
		fontSize: 17,
	},
	aisle: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		paddingHorizontal: 16,
		paddingTop: 16,
		paddingBottom: 2,
	},
	suggestion: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		minHeight: TOUCH,
		paddingHorizontal: 16,
		borderRadius: TOUCH / 2,
	},
});
