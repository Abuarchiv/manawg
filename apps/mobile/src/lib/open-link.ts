import { Linking } from 'react-native';

/** Opens a page in the phone's browser or an address in its mail app; without one nothing happens. */
export function openLink(url: string): void {
	Linking.openURL(url).catch(() => {});
}
