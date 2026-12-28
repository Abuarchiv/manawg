import { useState } from 'react';
import { KeyboardAvoidingView, View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';
import { useAisleOrder } from '@/features/shopping/components/use-aisle-order';
import { Glyph } from '~/components/glyph';
import { GroceryPhoto } from '~/components/grocery-photo';
import { QuietCard } from '~/components/lead';
import { Moving } from '~/components/motion';
import { Screen } from '~/components/screen';
import { SectionHead } from '~/components/section-head';
import { ADD_BAR_ROOM, ShoppingAddBar } from '~/components/shopping-add-bar';
import { ShoppingGrid, Tile } from '~/components/shopping-grid';
import { BoughtRow, ShoppingTile, useItemHint } from '~/components/shopping-row';
import { ShoppingSkeleton } from '~/components/skeleton';
import { Tappable, Typography } from '~/components/ui';
import { useShownText } from '~/lib/hidden-members';
import { useT } from '~/lib/i18n';
import { openReport } from '~/lib/open-report';
import { useMembers, useShopping } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useColors } from '~/lib/theme';
import { isPendingItem, useShoppingActions } from '~/lib/use-shopping-actions';

const BOUGHT_PREVIEW = 20;
/** So few bought items are shown right away; more fold away behind their heading. */
const ALWAYS_SHOWN = 3;

export default function Shopping() {
	const t = useT();
	const flat = useFlat();
	const shopping = useShopping();
	const members = useMembers();
	const { add, toggle, remove, busyIds, settlingIds, rowKey } = useShoppingActions();
	const shown = useShownText();
	const items = shopping.data?.items ?? [];
	const open = useAisleOrder(
		items.filter((item) => !item.boughtAt || settlingIds.has(item.id)),
		shopping.data !== undefined,
	);
	const bought = items
		.filter((item) => item.boughtAt && !settlingIds.has(item.id))
		.sort((a, b) => Date.parse(b.boughtAt ?? '') - Date.parse(a.boughtAt ?? ''));

	const props = (item: ShoppingItem) => ({
		item: {
			...item,
			name: shown(item.addedByMemberId, item.name),
			quantity: item.quantity && shown(item.addedByMemberId, item.quantity),
		},
		busy: busyIds.has(item.id) || isPendingItem(item),
		removable: item.addedByMemberId === flat.memberId || members.data?.viewerIsAdmin === true,
		onToggle: () => void toggle(item),
		onRemove: () => void remove(item),
		onReport:
			item.addedByMemberId === flat.memberId ? undefined : () => openReport('shopping', item.id),
	});
	const hint = useItemHint(
		open.some((item) => props(item).removable),
		open.some((item) => props(item).onReport),
	);

	return (
		<KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
			{/* The field below lies on the page, and the padding above the keyboard only moves what is in the flow. */}
			<View style={{ flex: 1 }}>
				<Screen
					title={t('native.shopping')}
					queries={[shopping]}
					loadError={{ key: 'shopping.load.list' }}
					skeleton={<ShoppingSkeleton />}
				>
					{() => (
						<LayoutAnimationConfig skipEntering>
							{open.length > 0 ? (
								<Moving>
									<View style={{ gap: 12 }}>
										<ShoppingGrid>
											{open.map((item) => (
												<Moving key={rowKey(item.id)}>
													<ShoppingTile {...props(item)} />
												</Moving>
											))}
										</ShoppingGrid>
										{hint ? (
											<Typography variant="meta" color="mutedForeground">
												{hint}
											</Typography>
										) : null}
									</View>
								</Moving>
							) : (
								<View style={{ gap: 20 }}>
									<QuietCard
										thing="bread"
										title={t('native.shoppingEmpty')}
										detail={t('native.shoppingEmptyHint')}
									/>
									<Suggestions onAdd={add} />
								</View>
							)}
							{bought.length > 0 ? (
								<Moving>
									<Bought
										items={bought.slice(0, BOUGHT_PREVIEW)}
										count={bought.length}
										props={props}
									/>
								</Moving>
							) : null}
							<View style={{ height: ADD_BAR_ROOM - 24 }} />
						</LayoutAnimationConfig>
					)}
				</Screen>
				<ShoppingAddBar onAdd={add} />
			</View>
		</KeyboardAvoidingView>
	);
}

/** What is already bought: with more than a few, one heading with a few photos folds the rows. */
function Bought({
	items,
	count,
	props,
}: {
	items: ShoppingItem[];
	count: number;
	props: (item: ShoppingItem) => Parameters<typeof BoughtRow>[0];
}) {
	const t = useT();
	const colors = useColors();
	const [open, setOpen] = useState(false);
	const folds = count > ALWAYS_SHOWN;
	const title = t('shopping.list.bought', { count });
	return (
		<View style={{ gap: 4 }}>
			{folds ? (
				<Tappable
					accessibilityRole="button"
					accessibilityState={{ expanded: open }}
					onPress={() => setOpen(!open)}
					scale={0.98}
					style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 }}
				>
					<Typography variant="heading" accessibilityRole="header">
						{title}
					</Typography>
					<View style={open ? { transform: [{ rotate: '180deg' }] } : null}>
						<Glyph name="chevronDown" size={20} color={colors.mutedForeground} />
					</View>
					{open ? null : (
						<View
							accessibilityElementsHidden
							importantForAccessibility="no-hide-descendants"
							style={{ flexDirection: 'row', marginLeft: 'auto', paddingLeft: 16, opacity: 0.8 }}
						>
							{items.slice(0, 3).map((item) => (
								<View key={item.id} style={{ width: 36, marginLeft: -16, alignItems: 'center' }}>
									<GroceryPhoto name={props(item).item.name} box={38} />
								</View>
							))}
						</View>
					)}
				</Tappable>
			) : (
				<SectionHead>{title}</SectionHead>
			)}
			{open || !folds ? (
				<View>
					{items.map((item) => (
						<Moving key={item.id}>
							<BoughtRow {...props(item)} />
						</Moving>
					))}
				</View>
			) : null}
		</View>
	);
}

/** Typical first items of a new list: a tap puts one on it. */
function Suggestions({ onAdd }: { onAdd: (text: string) => Promise<boolean> }) {
	const t = useT();
	const colors = useColors();
	return (
		<View style={{ gap: 12 }}>
			<SectionHead>{t('shopping.suggestions.staples')}</SectionHead>
			<ShoppingGrid>
				{t('native.suggestions')
					.split(', ')
					.map((name) => (
						<Tile
							key={name}
							name={name}
							label={t('shopping.suggestions.addAria', { name })}
							onPress={() => void onAdd(name)}
							corner={
								<View
									style={{
										position: 'absolute',
										right: 4,
										bottom: 4,
										width: 28,
										height: 28,
										borderRadius: 14,
										alignItems: 'center',
										justifyContent: 'center',
										backgroundColor: colors.secondary,
									}}
								>
									<Glyph name="plus" size={17} color={colors.foreground} strokeWidth={2.4} />
								</View>
							}
						/>
					))}
			</ShoppingGrid>
		</View>
	);
}
