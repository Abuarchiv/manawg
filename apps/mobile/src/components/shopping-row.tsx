import { useRef, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';
import { CheckCircle } from '~/components/check-circle';
import { Glyph } from '~/components/glyph';
import { GroceryPhoto } from '~/components/grocery-photo';
import { Tile } from '~/components/shopping-grid';
import { LONG_PRESS_MS, MemberAvatar, Row, Typography } from '~/components/ui';
import { useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { useFlat } from '~/lib/session';
import { FACE, FONT, useColors } from '~/lib/theme';

type ItemProps = {
	item: ShoppingItem;
	busy: boolean;
	removable: boolean;
	onToggle: () => void;
	onRemove: () => void;
	/** Only for what somebody else has added. */
	onReport?: (() => void) | undefined;
};

/** What can be done with an item besides ticking it off, and what a long press on it leads to. */
function useItemMenu({ item, busy, removable, onRemove, onReport }: ItemProps) {
	const t = useT();
	const canRemove = removable && !busy;
	const actions = [
		...(canRemove ? [{ name: 'delete', label: t('native.remove') }] : []),
		...(onReport ? [{ name: 'report', label: t('native.report') }] : []),
	];
	const onAction = (name: string) => (name === 'report' ? onReport?.() : onRemove());
	const choose = () =>
		Alert.alert(item.name, undefined, [
			{ text: t('native.remove'), style: 'destructive', onPress: onRemove },
			{ text: t('native.report'), onPress: onReport },
			{ text: t('native.cancel'), style: 'cancel' },
		]);
	return { canRemove, actions, onAction, choose };
}

/** What a long press on an open item does, in words. */
export function useItemHint(remove: boolean, report: boolean): string | undefined {
	const t = useT();
	if (remove && report) return t('native.removeOrReportHint');
	if (remove) return t('native.removeHint');
	return report ? t('native.reportHint') : undefined;
}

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
 * An item on the open list: a tap ticks it off, a long press removes or reports it. The face is
 * whoever put it on the list.
 */
export function ShoppingTile(props: ItemProps) {
	const { item, busy, onToggle, onRemove, onReport } = props;
	const t = useT();
	const colors = useColors();
	const { people } = usePeople();
	const ticked = item.boughtAt !== null;
	const { who, name } = usePerson(item, false);
	const { canRemove, actions, onAction, choose } = useItemMenu(props);
	const hint = useItemHint(canRemove, onReport !== undefined);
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
			hint={hint}
			state={{ checked: ticked, busy }}
			actions={actions}
			onAction={onAction}
			disabled={busy}
			onPress={onToggle}
			onLongPress={canRemove && onReport ? choose : canRemove ? onRemove : onReport}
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
export function BoughtRow(props: ItemProps) {
	const { item, busy, onToggle, onRemove, onReport } = props;
	const t = useT();
	const colors = useColors();
	const { people } = usePeople();
	const { who, name } = usePerson(item, true);
	const by = people.length > 1 ? t('shopping.row.boughtBy', { who, name }) : null;
	const detail = busy ? t('shopping.row.saving') : [item.quantity, by].filter(Boolean).join(', ');
	const { canRemove, actions, onAction } = useItemMenu(props);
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
			onAccessibilityAction={(event) => onAction(event.nativeEvent.actionName)}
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
						numberOfLines={2}
						style={{ textDecorationLine: 'line-through' }}
					>
						{item.name}
					</Typography>
					{detail ? (
						<Typography variant="meta" color="mutedForeground" numberOfLines={2}>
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
						<Typography variant="meta" style={{ color: '#ffffff', fontFamily: FONT.semibold }}>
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
