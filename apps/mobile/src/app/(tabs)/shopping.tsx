import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, type ScrollViewInstance, View } from 'react-native';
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
import { BoughtRow, ShoppingTile } from '~/components/shopping-row';
import { ShoppingSkeleton } from '~/components/skeleton';
import { ThingTile } from '~/components/thing';
import { Button, Row, RowWords, Tappable, Typography } from '~/components/ui';
import { confirm } from '~/lib/confirm';
import { useShownText } from '~/lib/hidden-members';
import { useT } from '~/lib/i18n';
import { openReport } from '~/lib/open-report';
import { useMembers, useShopping } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useShoppingOutbox } from '~/lib/shopping-outbox';
import { FACE, TOUCH, useColors } from '~/lib/theme';
import { useFreshPurchases } from '~/lib/use-fresh-purchases';
import { useShoppingActions } from '~/lib/use-shopping-actions';

/** The bought rows are not virtualised, so they come in steps. */
const BOUGHT_STEP = 20;
/** So many items stand in the words of the expense for them. */
const NAMED = 5;
/** So few bought items are shown right away; more fold away behind their heading. */
const ALWAYS_SHOWN = 3;
/** Until a new item has its place in the grid. */
const SCROLL_DELAY_MS = 80;

/** As on the start page: what the page remembers belongs to one flat. */
export default function Shopping() {
	return <ShoppingPage key={useFlat().code} />;
}

function ShoppingPage() {
	const t = useT();
	const flat = useFlat();
	const shopping = useShopping();
	const members = useMembers();
	const { add, toggle, remove, clearBought, clearing, isBusy, settlingIds, rowKey } =
		useShoppingActions();
	const shown = useShownText();
	const items = shopping.data?.items ?? [];
	const rows = new Map(
		items
			.filter((item) => !item.boughtAt || settlingIds.has(item.id))
			.map((item) => [rowKey(item.id), item]),
	);
	// By the id of the row, so an item that gets its own once it is saved keeps its place.
	const open = useAisleOrder(
		[...rows].map(([id, item]) => ({ ...item, id })),
		shopping.data !== undefined,
	).flatMap(({ id }) => rows.get(id) ?? []);
	const bought = items
		.filter((item) => item.boughtAt && !settlingIds.has(item.id))
		.sort((a, b) => Date.parse(b.boughtAt ?? '') - Date.parse(a.boughtAt ?? ''));

	const props = (item: ShoppingItem) => ({
		item: {
			...item,
			name: shown(item.addedByMemberId, item.name),
			quantity: item.quantity && shown(item.addedByMemberId, item.quantity),
		},
		busy: isBusy(item),
		removable: item.addedByMemberId === flat.memberId || members.data?.viewerIsAdmin === true,
		onToggle: () => toggle(item),
		onRemove: () => void remove(item),
		onReport:
			item.addedByMemberId === flat.memberId ? undefined : () => openReport('shopping', item.id),
	});
	const purchases = useFreshPurchases(bought);
	const { waiting } = useShoppingOutbox(flat.memberId);

	// A new item goes to the end of the grid: while someone types it comes into view above the
	// field, as on the web.
	const page = useRef<ScrollViewInstance>(null);
	const gridEnd = useRef(0);
	const count = open.length;
	const lastCount = useRef(count);
	useEffect(() => {
		const grew = count > lastCount.current;
		lastCount.current = count;
		if (!grew || !Keyboard.isVisible()) return;
		const timer = setTimeout(
			() =>
				page.current?.measure((_x, _y, _width, height) =>
					page.current?.scrollTo({
						y: Math.max(0, gridEnd.current + ADD_BAR_ROOM - height),
					}),
				),
			SCROLL_DELAY_MS,
		);
		return () => clearTimeout(timer);
	}, [count]);

	return (
		<KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
			{/* The field below lies on the page, and the padding above the keyboard only moves what is in the flow. */}
			<View style={{ flex: 1 }}>
				<Screen
					title={t('native.shopping')}
					queries={[shopping]}
					loadError={{ key: 'shopping.load.list' }}
					skeleton={<ShoppingSkeleton />}
					scroll={page}
				>
					{() => (
						<LayoutAnimationConfig skipEntering>
							{waiting.some((entry) => entry.tried) ? (
								<Typography
									variant="meta"
									color="mutedForeground"
									accessibilityLiveRegion="polite"
									// Close to the line about the connection, which it belongs to.
									style={shopping.error ? { marginTop: -12 } : null}
								>
									{t('offline.copy.remaining', { count: waiting.length })}
								</Typography>
							) : null}
							{open.length > 0 ? (
								<Moving
									onLayout={({ nativeEvent: { layout } }) => {
										gridEnd.current = layout.y + layout.height;
									}}
								>
									<ShoppingGrid>
										{open.map((item) => (
											<Moving key={rowKey(item.id)}>
												<ShoppingTile {...props(item)} />
											</Moving>
										))}
									</ShoppingGrid>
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
							{purchases.items.length > 0 ? (
								<Moving>
									<ReceiptRow
										names={purchases.items.map((item) => props(item).item.name)}
										words={purchases.items
											.filter((item) => props(item).item.name === item.name)
											.map((item) => item.name)}
										onOpen={purchases.onOpen}
										onDismiss={purchases.dismiss}
									/>
								</Moving>
							) : null}
							{bought.length > 0 ? (
								<Moving>
									<Bought
										items={bought}
										props={props}
										clearing={clearing}
										onClear={
											members.data?.viewerIsAdmin
												? () =>
														confirm(t, {
															title: t('shopping.clearDialog.title'),
															body: t('shopping.clearDialog.description', {
																count: bought.length,
															}),
															action: t('shopping.clearDialog.confirm'),
															onConfirm: () => void clearBought(),
														})
												: undefined
										}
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

/** After a shopping trip: the way to enter what it cost, or to put the question away. */
function ReceiptRow({
	names,
	words,
	onOpen,
	onDismiss,
}: {
	names: string[];
	/** The names everyone may read in the expense: without those that only this phone hides. */
	words: string[];
	/** Gets the words the form starts with. */
	onOpen: (description: string) => void;
	onDismiss: () => void;
}) {
	const t = useT();
	const router = useRouter();
	const colors = useColors();
	return (
		<View style={{ flexDirection: 'row', alignItems: 'center' }}>
			<Row
				onPress={() => {
					const description =
						words.length > 0
							? t('shopping.receipt.description', { names: words.slice(0, NAMED).join(', ') })
							: t('expenses.categories.groceries');
					onOpen(description);
					router.navigate({
						pathname: '/new-expense',
						params: { category: 'groceries', description },
					});
				}}
				style={{ flex: 1, minWidth: 0 }}
			>
				<ThingTile thing="receipt" size={FACE.row} />
				<RowWords title={t('shopping.receipt.cta')} detail={names.join(', ')} />
			</Row>
			<Tappable
				accessibilityRole="button"
				accessibilityLabel={t('shopping.receipt.dismiss')}
				onPress={onDismiss}
				style={{ width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' }}
			>
				<Glyph name="close" size={20} color={colors.mutedForeground} />
			</Tappable>
		</View>
	);
}

/** What is already bought: with more than a few, one heading with a few photos folds the rows. */
function Bought({
	items,
	props,
	clearing,
	onClear,
}: {
	items: ShoppingItem[];
	props: (item: ShoppingItem) => Parameters<typeof BoughtRow>[0];
	clearing: boolean;
	/** Takes all of them off the list; only for admins. */
	onClear: (() => void) | undefined;
}) {
	const t = useT();
	const colors = useColors();
	const [open, setOpen] = useState(false);
	const [limit, setLimit] = useState(BOUGHT_STEP);
	const count = items.length;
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
					{items.slice(0, limit).map((item) => (
						<Moving key={item.id}>
							<BoughtRow {...props(item)} />
						</Moving>
					))}
				</View>
			) : null}
			{open && count > limit ? (
				<Button
					variant="secondary"
					label={t('shopping.list.showMore', { count: count - limit })}
					onPress={() => setLimit(limit + BOUGHT_STEP)}
				/>
			) : null}
			{open && folds && onClear ? (
				<Button
					variant="plain"
					label={t('shopping.list.clearBought')}
					accessibilityLabel={t('shopping.list.clearBoughtAria', { count })}
					busy={clearing}
					onPress={onClear}
				/>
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
