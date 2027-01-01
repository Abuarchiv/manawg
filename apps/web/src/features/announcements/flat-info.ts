import type { Thing } from '@/shared/things';

/** What everyone in a flat looks up again and again, each with its photo; the texts are in the catalog. */
export const FLAT_INFO = [
	{ id: 'wifi', thing: 'router' },
	{ id: 'rubbish', thing: 'greenbin' },
	{ id: 'rules', thing: 'books' },
	{ id: 'contacts', thing: 'keys' },
	{ id: 'meter', thing: 'bulb' },
] as const satisfies ReadonlyArray<{ id: string; thing: Thing }>;

/** The password field of the Wi-Fi template in every language; a post keeps the one it was written in. */
const PASSWORD =
	/^(?:Passwort|Password|Contraseña|Mot de passe|Wachtwoord|Hasło|Palavra-passe|Şifre)\s*:(.+)$/im;

/** The password alone, so that it can be pasted into the Wi-Fi settings; null without one. */
export function passwordIn(text: string): string | null {
	return PASSWORD.exec(text)?.[1]?.trim() || null;
}

/**
 * Where the return key leads from the end of a line: behind the colon of the next field, if that is
 * still empty; null when it should start a new line as usual.
 */
export function nextEmptyField(text: string, caret: number): number | null {
	const field = /^ *\n[^\n:]+: *(?=\n|$)/.exec(text.slice(caret));
	return field && caret + field[0].length;
}

/**
 * The text without the fields of a template ("Password:") that nobody filled in; empty when only
 * its title is left. A text that does not begin with the title of a template stays as it is.
 */
export function withoutEmptyFields(text: string, templates: readonly string[]): string {
	const trimmed = text.trim();
	const [title = '', ...lines] = trimmed.split('\n');
	const template = templates.find((entry) => entry.startsWith(`${title.trim()}\n`));
	if (!template) return trimmed;
	const fields = new Set(template.split('\n').map((line) => line.trim()));
	const left = lines.filter((line) => !fields.has(line.trim()));
	if (left.length === lines.length) return trimmed;
	return left.some((line) => line.trim()) ? [title, ...left].join('\n').trim() : '';
}
