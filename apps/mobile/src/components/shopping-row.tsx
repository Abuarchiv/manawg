import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';
import { CheckCircle } from '~/components/check-circle';
import { Glyph } from '~/components/glyph';
import { GroceryPhoto } from '~/components/grocery-photo';
import { Tile } from '~/components/shopping-grid';
import { LONG_PRESS_MS, MemberAvatar, nameLines, Row, Typography } from '~/components/ui';
import { useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { useFlat } from '~/lib/session';
import { FACE, FONT, useColors, useScheme } from '~/lib/theme';

type ItemProps = {
	item: ShoppingItem;
	busy: boolean;
	removable: boolean;
	onToggle: () => void;
	onRemove: () => void;
	/** Only for what somebody else has added. */
	onReport?: (() => void) | undefined;
};

/** Who put the item on the list, or who bought it. */
function usePerson(item: ShoppingItem, bought: boolean) {
	const t = useT();
	const flat = useFlat();
	const { find } = usePeople();
	const personId = bought ? item.boughtByMemberId : item.addedByMemberId;
	const who = personId === flat.memberId ? 'self' : 'other';
	const name = find(personId)?.name ?? t('common.unknownPerson');
	return { who, name };
}

/**
 * An item on the open list: a tap on the picture ticks it off, one on the name opens it. The face
 * is whoever put it on the list.
 */
export function ShoppingTile({ item, busy, onToggle }: ItemProps) {
	const t = useT();
	const router = useRouter();
	const colors = useColors();
	const { people } = usePeople();
	const ticked = item.boughtAt !== null;
	const { who, name } = usePerson(item, false);
	return (
		<Tile
			name={item.name}
			detail={busy ? t('shopping.row.saving') : (item.quantity ?? undefined)}
			ticked={ticked}
			struck={ticked}
			face={
				people.length > 1 ? (
					<MemberAvatar name={name} size={20} ring={ticked ? colors.brand : colors.background} />
				) : null
			}
			corner={<TickCircle checked={ticked} />}
			label={[
				item.name,
				item.quantity,
				people.length > 1 ? t('shopping.row.addedBy', { who, name }) : null,
			]
				.filter(Boolean)
				.join(', ')}
			state={{ checked: ticked, busy }}
			disabled={busy}
			onPress={onToggle}
			onOpen={{
				label: [t('shopping.row.actionsAria', { name: item.name }), item.quantity]
					.filter(Boolean)
					.join(', '),
				onPress: () => router.navigate({ pathname: '/item/[id]', params: { id: item.id } }),
			}}
		/>
	);
}

/** The check of a tile: an empty ring, white on the green of a ticked one. */
function TickCircle({ checked }: { checked: boolean }) {
	const colors = useColors();
	return (
		<View
			style={{
				position: 'absolute',
				top: 4,
				right: 4,
				width: 24,
				height: 24,
				borderRadius: 12,
				borderWidth: 1.5,
				alignItems: 'center',
				justifyContent: 'center',
				borderColor: checked ? colors.onBrand : colors.input,
				backgroundColor: checked ? colors.onBrand : colors.background,
			}}
		>
			{checked ? <Glyph name="check" size={14} color={colors.brand} strokeWidth={3.2} /> : null}
		</View>
	);
}

/** A bought item, quieter than what is still to buy: a tap puts it back on the list, a swipe removes it. */
export function BoughtRow({ item, busy, removable, onToggle, onRemove, onReport }: ItemProps) {
	const t = useT();
	const colors = useColors();
	const dark = useScheme() === 'dark';
	const { people } = usePeople();
	const { who, name } = usePerson(item, true);
	const by = people.length > 1 ? t('shopping.row.boughtBy', { who, name }) : null;
	const detail = busy ? t('shopping.row.saving') : [item.quantity, by].filter(Boolean).join(', ');
	const canRemove = removable && !busy;
	const actions = [
		...(canRemove ? [{ name: 'delete', label: t('native.remove') }] : []),
		...(onReport ? [{ name: 'report', label: t('native.report') }] : []),
	];
	// Letting go after a swipe can still count as a press; until the row is closed again, a press
	// must not put the item back.
	const swiped = useRef(false);
	// The red area is painted only while the row moves, or it would shine through the row's edges.
	const [actionVisible, setActionVisible] = useState(false);

	const row = (
		<Pressable
			accessibilityRole="checkbox"
			accessibilityState={{ checked: true, busy }}
			accessibilityLabel={[item.name, detail].filter(Boolean).join(', ')}
			accessibilityActions={actions}
			onAccessibilityAction={(event) =>
				event.nativeEvent.actionName === 'report' ? onReport?.() : onRemove()
			}
			disabled={busy}
			onPress={() => {
				if (!swiped.current) onToggle();
			}}
			onLongPress={onReport}
			delayLongPress={LONG_PRESS_MS}
			android_ripple={{ color: colors.border, foreground: true }}
			style={{ backgroundColor: colors.background }}
		>
			<Row>
				<View style={{ width: FACE.row, alignItems: 'center', opacity: 0.6 }}>
					<GroceryPhoto name={item.name} box={FACE.row} />
				</View>
				<View style={{ flex: 1, minWidth: 0 }}>
					<Typography
						variant="strong"
						color="mutedForeground"
						numberOfLines={nameLines()}
						style={{ textDecorationLine: 'line-through' }}
					>
						{item.name}
					</Typography>
					{detail ? (
						<Typography variant="meta" color="mutedForeground" numberOfLines={nameLines()}>
							{detail}
						</Typography>
					) : null}
				</View>
				<CheckCircle checked />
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
			onSwipeableClose={() => {
				swiped.current = false;
				setActionVisible(false);
			}}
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
					<View>
						<Typography
							variant="meta"
							style={{
								color: dark ? colors.background : '#ffffff',
								fontFamily: FONT.semibold,
							}}
						>
							{t('native.remove')}
						</Typography>
					</View>
				</Pressable>
			)}
		>
			{row}
		</Swipeable>
	);
}
