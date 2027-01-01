import type AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiError, isMembershipLost } from '~/lib/api-errors';
import type { Flat } from '~/lib/session';

/** The choice of this phone. It stays when somebody signs out. */
const CHOICE_KEY = 'manawg:push';
/** The token and the memberships the server knows for this phone; a membership also names the account. */
const REGISTRATION_KEY = 'manawg:push-registration';

type PushFlat = Pick<Flat, 'code' | 'memberId'>;
type Registration = { token: string; members: string[]; app?: string };
/** Another value registers every phone once more, so the server learns what its app can show. */
const APP = 'chat board calendar';

type Dependencies = {
	/** The flats of the account as the server has them now. */
	readFlats: () => Promise<readonly PushFlat[]>;
	storage: Pick<typeof AsyncStorage, 'getItem' | 'setItem' | 'removeItem'>;
	subscribe: (flat: PushFlat, token: string) => Promise<unknown>;
	unsubscribe: (flat: PushFlat, token: string) => Promise<unknown>;
};

/**
 * Keeps this phone registered for push in every flat of the account, as long as the switch is on.
 * Only what the server does not know yet is sent, so a start of the app turns nothing back on.
 */
export function createPushRegistry({ readFlats, storage, subscribe, unsubscribe }: Dependencies) {
	// Grows when the session ends, so a registration still on its way is not noted for the next one.
	let session = 0;
	let queue: Promise<unknown> = Promise.resolve();

	/** One change after the other: the switch and the check at the start may overlap. */
	function inTurn<T>(task: () => Promise<T>): Promise<T> {
		const result = queue.then(task);
		queue = result.catch(() => {});
		return result;
	}

	async function registration(): Promise<Registration | null> {
		const stored = await storage.getItem(REGISTRATION_KEY).catch(() => null);
		return stored ? (JSON.parse(stored) as Registration) : null;
	}

	const isOn = async () => (await storage.getItem(CHOICE_KEY)) === 'on';

	/** Registers the flats that are new; `failed` holds the first error, `members` who is registered. */
	async function register(flats: readonly PushFlat[], token: string, lost?: string) {
		const started = session;
		const known = await registration();
		let members = flats
			.map((flat) => flat.memberId)
			.filter(
				(id) =>
					known?.app === APP && known.token === token && known.members.includes(id) && id !== lost,
			);
		const save = async () => {
			if (session !== started) return;
			await storage.setItem(REGISTRATION_KEY, JSON.stringify({ token, members, app: APP }));
		};
		// Before the first request: a sign-out in between has to know the token.
		await save();
		let failed: unknown;
		for (const flat of flats) {
			if (session !== started) break;
			if (members.includes(flat.memberId)) continue;
			try {
				await subscribe(flat, token);
				members = [...members, flat.memberId];
				await save();
			} catch (error) {
				failed ??= error;
			}
		}
		return { members, failed };
	}

	return {
		isOn,

		/**
		 * Fails when not a single flat could be registered; the others follow with the next `sync`. So do
		 * all of them without a token, once the phone allows notifications.
		 */
		turnOn: (flats: readonly PushFlat[], token: string | null) =>
			inTurn(async () => {
				if (token) {
					const { members, failed } = await register(flats, token);
					if (failed && members.length === 0) throw failed;
				}
				await storage.setItem(CHOICE_KEY, 'on');
			}),

		/**
		 * Fails when a flat could not be reached: then the switch stays on, and so does push. Asks for the
		 * flats first, because one the person was moved out of, or whose code is new, refuses for good.
		 */
		turnOff: () =>
			inTurn(async () => {
				const known = await registration();
				if (known) {
					let { members } = known;
					for (const flat of await readFlats()) {
						await unsubscribe(flat, known.token).catch((error) => {
							// Moved out in this very moment: the server sends nothing to a former member.
							if (!(error instanceof ApiError && isMembershipLost(error.code))) throw error;
						});
						members = members.filter((id) => id !== flat.memberId);
						await storage.setItem(REGISTRATION_KEY, JSON.stringify({ ...known, members }));
					}
				}
				await storage.setItem(CHOICE_KEY, 'off');
				await storage.removeItem(REGISTRATION_KEY);
			}),

		/** Registers what is new since the last time; `lost` is a membership the server no longer knows. */
		sync: (flats: readonly PushFlat[], token: string, lost?: string) =>
			inTurn(async () => {
				if (await isOn()) await register(flats, token, lost);
			}),

		/**
		 * The account is in no flat any more, and the server has dropped its memberships. Someone taken
		 * back in keeps the same one, which has to count as new. The token stays for the sign-out.
		 */
		leaveAll: () =>
			inTurn(async () => {
				const started = session;
				const known = await registration();
				if (!known || session !== started) return;
				await storage.setItem(REGISTRATION_KEY, JSON.stringify({ ...known, members: [] }));
			}),

		/** The token the server knows, to hand in with the sign-out. */
		token: async () => (await registration())?.token ?? null,

		/**
		 * The session is over, and with it the registration; answers with the token that was registered.
		 * The choice stays for the next sign-in.
		 */
		async forget(): Promise<string | null> {
			session += 1;
			const known = await registration();
			await storage.removeItem(REGISTRATION_KEY);
			return known?.token ?? null;
		},
	};
}
