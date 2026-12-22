import { useRef, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';
import { CHECK_SIZE, CheckCircle } from '~/components/check-circle';
import { Avatar, Row, Typography } from '~/components/ui';
import { useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { useFlat } from '~/lib/session';
import { FONT, GUTTER, useColors } from '~/lib/theme';

const TEXT_INSET = GUTTER + CHECK_SIZE + 12;

/** An item on the list: a tap checks it off, a swipe removes it. */
export function ShoppingRow({
	item,
	first,
	busy,
	removable,
	onToggle,
	onRemove,
}: {
	item: ShoppingItem;
	first: boolean;
	busy: boolean;
	removable: boolean;
	onToggle: () => void;
	onRemove: () => void;
}) {
	const t = useT();
	const flat = useFlat();
	const colors = useColors();
	const { find, colorOf } = usePeople();
	const bought = item.boughtAt !== null;
	const personId = bought ? item.boughtByMemberId : item.addedByMemberId;
	const who = personId === flat.memberId ? 'self' : 'other';
	const name = find(personId)?.name ?? t('common.unknownPerson');
	const detail = t(bought ? 'shopping.row.boughtBy' : 'shopping.row.addedByShort', { who, name });
	const canRemove = removable && !busy;
	// Letting go after a swipe can still count as a press; until the row is closed again, a press
	// must not check the item off.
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
			onPress={() => {
				if (!swiped.current) onToggle();
			}}
			android_ripple={{ color: colors.border, foreground: true }}
			style={({ pressed }) => ({
				backgroundColor: pressed && Platform.OS !== 'android' ? colors.muted : colors.card,
			})}
		>
			<Row first={first} inset={TEXT_INSET} style={{ minHeight: 52, paddingVertical: 8 }}>
				<CheckCircle checked={bought} color={colorOf(bought ? personId : flat.memberId)} />
				<Typography
					color={bought ? 'mutedForeground' : 'foreground'}
					style={[
						{ flex: 1, fontFamily: FONT.medium },
						bought ? { textDecorationLine: 'line-through' } : null,
					]}
				>
					{item.name}
				</Typography>
				{item.quantity ? (
					<Typography
						variant="meta"
						color="mutedForeground"
						style={{ fontSize: 15, maxWidth: '40%' }}
					>
						{item.quantity}
					</Typography>
				) : null}
				{bought ? null : <Avatar name={name} color={colorOf(personId)} size={24} />}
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
