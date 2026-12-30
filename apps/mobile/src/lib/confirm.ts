import { usePreventRemove } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { useT } from '~/lib/i18n';
import { useFlat } from '~/lib/session';

/** Asks before something that cannot be taken back; `action` names it on the button. */
export function confirm(
	t: ReturnType<typeof useT>,
	{
		title,
		body,
		action,
		onConfirm,
	}: Record<'title' | 'body' | 'action', string> & {
		onConfirm: () => void;
	},
) {
	Alert.alert(title, body, [
		{ text: t('native.cancel'), style: 'cancel' },
		{ text: action, style: 'destructive', onPress: onConfirm },
	]);
}

/**
 * Whether the form is still on screen. It can be closed while it saves: then the answer must not
 * close the screen below, and an error needs a notice, because the form that would show it is gone.
 */
export function useStillOpen() {
	const open = useRef(true);
	useEffect(() => {
		open.current = true;
		return () => {
			open.current = false;
		};
	}, []);
	return open;
}

/** Back, the close button and the swipe ask first while a form holds something not yet saved. */
export function useKeepEntries(unsaved: boolean) {
	const t = useT();
	const { code } = useFlat();
	// A tapped notification may open another flat, which the entries do not belong to.
	const [openedIn] = useState(code);
	const [discarded, setDiscarded] = useState(false);
	usePreventRemove(unsaved && !discarded && code === openedIn, ({ repeat }) =>
		Alert.alert(t('expenses-recurring.modal.discardTitle'), undefined, [
			{ text: t('expenses-recurring.modal.keepEditing'), style: 'cancel' },
			{
				text: t('expenses-recurring.modal.discard'),
				style: 'destructive',
				onPress: () => {
					setDiscarded(true);
					repeat();
				},
			},
		]),
	);
}
