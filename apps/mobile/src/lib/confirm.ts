import { Alert } from 'react-native';
import type { useT } from '~/lib/i18n';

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
