import { useEffect, useRef, useState } from 'react';
import { Keyboard, Platform, TextInput, type TextInputInstance, View } from 'react-native';
import { parseShoppingInput } from '@/features/shopping/parse-shopping-input';
import { groceryThing } from '@/shared/things';
import { useTabBarRoom } from '~/components/screen';
import { useSnackbarLift } from '~/components/snackbar';
import { Thing } from '~/components/thing';
import { AddButton } from '~/components/ui';
import { locale, useT } from '~/lib/i18n';
import { FIELD, FONT, GUTTER, TOUCH, useColors } from '~/lib/theme';

/** Length limit of the name, as on the web. */
const NAME_MAX = 160;
/** The field with the room above and below it. */
export const ADD_BAR_ROOM = FIELD + 16;

/** True while the on-screen keyboard is up, which then takes the place of the tab bar. */
function useKeyboardUp() {
	const [up, setUp] = useState(false);
	useEffect(() => {
		const ios = Platform.OS === 'ios';
		const shown = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () =>
			setUp(true),
		);
		const hidden = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () =>
			setUp(false),
		);
		return () => {
			shown.remove();
			hidden.remove();
		};
	}, []);
	return up;
}

/**
 * The field to add an item, a pill above the tab bar with the round green button inside. As soon
 * as the word is known its photo appears in front of it.
 */
export function ShoppingAddBar({ onAdd }: { onAdd: (text: string) => Promise<boolean> }) {
	const t = useT();
	const colors = useColors();
	const room = useTabBarRoom();
	useSnackbarLift(ADD_BAR_ROOM);
	const keyboardUp = useKeyboardUp();
	const input = useRef<TextInputInstance>(null);
	const [text, setText] = useState('');
	const [focused, setFocused] = useState(false);
	const thing = groceryThing(parseShoppingInput(text, locale).name, locale);

	async function submit() {
		const value = text.trim();
		if (!value) return input.current?.focus();
		// Cleared at once so the next item can be typed while this one is saved.
		setText('');
		if (!(await onAdd(value))) setText((current) => current || value);
	}

	return (
		<View
			style={{
				position: 'absolute',
				left: 0,
				right: 0,
				bottom: 0,
				paddingTop: 8,
				paddingHorizontal: GUTTER,
				paddingBottom: (keyboardUp ? 0 : room) + 8,
				backgroundColor: colors.background,
			}}
		>
			<View
				style={{
					justifyContent: 'center',
					borderRadius: FIELD / 2,
					borderWidth: 2,
					borderColor: focused ? colors.ring : 'transparent',
					backgroundColor: colors.secondary,
				}}
			>
				<TextInput
					ref={input}
					accessibilityLabel={t('shopping.addBar.nameAria')}
					placeholder={t(focused ? 'shopping.addBar.example' : 'shopping.addBar.placeholder')}
					placeholderTextColor={colors.mutedForeground}
					selectionColor={colors.foreground}
					value={text}
					onChangeText={setText}
					onFocus={() => setFocused(true)}
					onBlur={() => setFocused(false)}
					onSubmitEditing={() => void submit()}
					submitBehavior="submit"
					returnKeyType="done"
					maxLength={NAME_MAX}
					style={{
						minHeight: FIELD - 4,
						paddingLeft: thing ? 60 : 18,
						paddingRight: 58,
						color: colors.foreground,
						fontFamily: FONT.regular,
						fontSize: 16,
						letterSpacing: 0,
						lineHeight: 21,
					}}
				/>
				{thing ? (
					<View
						pointerEvents="none"
						accessibilityElementsHidden
						importantForAccessibility="no-hide-descendants"
						style={{ position: 'absolute', left: 8, width: 46, alignItems: 'center' }}
					>
						<Thing thing={thing} box={42} />
					</View>
				) : null}
				<View style={{ position: 'absolute', right: 2 }}>
					<AddButton
						label={t('shopping.addBar.addAria')}
						onPress={() => void submit()}
						size={TOUCH}
					/>
				</View>
			</View>
		</View>
	);
}
