/** The IANA zone the device is set to; undefined where the engine does not tell. */
export function deviceTimeZone(): string | undefined {
	try {
		return new Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
	} catch {
		return undefined;
	}
}
