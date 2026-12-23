import { useState } from 'react';
import { KeyboardAvoidingView, StyleSheet, TextInput, View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';
import { CHECK_SIZE } from '~/components/check-circle';
import { Glyph } from '~/components/glyph';
import { Moving } from '~/components/motion';
import { EmptyState, Screen, Section } from '~/components/screen';
import { ShoppingRow } from '~/components/shopping-row';
import { ShoppingSkeleton } from '~/components/skeleton';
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
	const { add, toggle, remove, busyIds, settlingIds, rowKey } = useShoppingActions();
	const items = shopping.data?.items ?? [];
	const open = items.filter((item) => !item.boughtAt || settlingIds.has(item.id));
	const bought = items
		.filter((item) => item.boughtAt && !settlingIds.has(item.id))
		.sort((a, b) => Date.parse(b.boughtAt ?? '') - Date.parse(a.boughtAt ?? ''));

	const rows = (list: ShoppingItem[]) =>
		list.map((item, index) => (
			<Moving key={rowKey(item.id)}>
				<ShoppingRow
					item={item}
					first={index === 0}
					busy={busyIds.has(item.id) || isPendingItem(item)}
					removable={item.addedByMemberId === flat.memberId || members.data?.viewerIsAdmin === true}
					onToggle={() => void toggle(item)}
					onRemove={() => void remove(item)}
				/>
			</Moving>
		));

	return (
		<KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
			<Screen
				title={t('native.shopping')}
				queries={[shopping]}
				loadError={{ key: 'shopping.load.list' }}
				skeleton={<ShoppingSkeleton />}
				header={<AddBar onAdd={add} />}
			>
				{() => (
					<LayoutAnimationConfig skipEntering>
						{open.length > 0 ? (
							<Moving>
								<Card style={{ paddingBottom: 8 }}>
									{AISLES.map((aisle) => {
										const list = open.filter((item) => shoppingAisle(item.name) === aisle);
										return list.length > 0 ? (
											<Moving key={aisle}>
												<AisleHeading aisle={aisle} />
												{rows(list)}
											</Moving>
										) : null;
									})}
								</Card>
							</Moving>
						) : (
							<EmptyState title={t('native.shoppingEmpty')} hint={t('native.shoppingEmptyHint')}>
								<Suggestions onAdd={add} />
							</EmptyState>
						)}
						{bought.length > 0 ? (
							<Moving>
								<Section title={t('native.bought')} detail={String(bought.length)}>
									<Card>{rows(bought.slice(0, BOUGHT_PREVIEW))}</Card>
								</Section>
							</Moving>
						) : null}
					</LayoutAnimationConfig>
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
			<View style={{ width: CHECK_SIZE, alignItems: 'center' }}>
				<Glyph name={AISLE_GLYPHS[aisle]} size={20} color={colors.mutedForeground} />
			</View>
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
		letterSpacing: 0,
		lineHeight: 22,
	},
	aisle: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 12,
		paddingHorizontal: 16,
		paddingTop: 16,
		paddingBottom: 4,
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
