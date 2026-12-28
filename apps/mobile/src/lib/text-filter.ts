/**
 * Insults that mean nothing else in any of the app's languages. A word that is harmless in one of
 * them stays out, because a flat writes in several: "Pute" is turkey on a German shopping list,
 * "huren" is Dutch for renting, "finocchio" is fennel and "Kike" is a Spanish nickname.
 */
const BLOCKED = [
	// German
	...['arschloch', 'arschlöcher', 'fotze', 'fotzen', 'hurensohn', 'hurensöhne', 'nutte', 'nutten'],
	...['kanake', 'kanaken', 'missgeburt', 'neger', 'nigger', 'schlampe', 'schlampen'],
	...['schwuchtel', 'schwuchteln', 'wichser'],
	// English
	...['asshole', 'assholes', 'bitch', 'bitches', 'cunt', 'cunts', 'motherfucker'],
	...['motherfuckers', 'niggers', 'whore', 'whores'],
	// Spanish
	...['cabrón', 'cabrones', 'gilipollas', 'hijo de puta', 'hijoputa', 'maricón', 'maricones'],
	...['puta', 'putas'],
	// French
	...['bougnoule', 'connard', 'connards', 'connasse', 'enculé', 'enculés', 'fils de pute'],
	...['salope', 'salopes'],
	// Italian
	...['coglione', 'coglioni', 'figlio di puttana', 'frocio', 'froci', 'puttana', 'puttane'],
	...['stronza', 'stronzi', 'stronzo'],
	// Dutch
	...['hoerenzoon', 'kankerhoer', 'kankerlijer', 'klootzak', 'klootzakken', 'kutwijf'],
	...['teringlijer'],
	// Polish
	...['chuj', 'kurwa', 'kurwy', 'pierdol się', 'skurwiel', 'skurwysyn'],
	// Portuguese
	...['cabrão', 'cabrões', 'filho da puta'],
	// Turkish
	...['amcık', 'ibne', 'orospu', 'orospu çocuğu', 'piç', 'siktir'],
];

/** Lower-case words with single spaces around them; "İ" gets an extra dot that is taken off again. */
const words = (text: string) =>
	` ${text
		.normalize('NFC')
		.toLowerCase()
		.replaceAll('\u0307', '')
		.split(/[^\p{L}\p{N}]+/u)
		.join(' ')} `;

/** Whether a text contains one of the insults as a whole word. */
export function hasBlockedWord(text: string): boolean {
	const line = words(text);
	return BLOCKED.some((entry) => line.includes(` ${entry} `));
}

/** The same for every text in the body of a request, except the old values it is compared with. */
export function hasBlockedText(body: unknown): boolean {
	if (typeof body === 'string') return hasBlockedWord(body);
	if (typeof body !== 'object' || body === null) return false;
	return Object.entries(body).some(
		([key, value]) => !key.startsWith('expected') && hasBlockedText(value),
	);
}
