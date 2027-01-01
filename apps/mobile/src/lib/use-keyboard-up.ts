import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

/** True while the on-screen keyboard is up, which then takes the place of the tab bar. */
export function useKeyboardUp() {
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
