// Bullets, checkboxes and list numbers in front of an entry, also several ("- [ ] Milch").
const LIST_MARK = /^\s*(?:(?:[-*–—·‣◦▪☐☑✓✔]|\[[ xX]?\]|\d{1,2}[.)](?=\s))\s*)+/;

/** One entry per line, bullet, semicolon or comma; a decimal comma does not split. */
export function splitShoppingList(text: string): string[] {
	return text
		.split(/[\n\r;•]+|(?<!\d),|,(?!\d)/)
		.map((item) => item.replace(LIST_MARK, '').trim())
		.filter(Boolean);
}
