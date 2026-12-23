import { QUANTITY_MAX } from './components/constants';

// "2 Hafermilch", "1,5 L Milch", "3x Brot": leading amount (optional unit) then the name.
// German, English and Spanish unit words. Names that merely start with a digit ("7Up") stay whole because a space must follow.
// An English "of" after the amount ("2 packs of oat milk") is dropped from the name, and so is a
// Spanish "de" after a unit ("2 paquetes de leche", "2 kg de arroz").
const MEASURE =
	/x|×|stk\.?|stück|l|liter|ml|g|kg|pcs?|litres?|liters?|kilos?|lbs?|oz|docenas?|litros?/;
const PACKAGING =
	/packungen|packung|pck\.?|dosen|dose|flaschen|flasche|rollen|rolle|gläser|glas|beutel|bund|tüten?|becher|kisten?|kasten|kästen|tafeln?|netze?|stangen?|tuben?|sack|säcke|pakete?|päckchen|packs?|rolls?|cans?|bottles?|bags?|boxes|box|jars?|paquetes?|latas?|botellas?|bolsas?|cajas?|botes?|frascos?/;
// Before one of these the packaging is the item itself: "20 Becher mit Deckel", "20 Becher (groß)".
const NO_CONTENTS =
	/(?:mit|ohne|für|aus|von|zum|zur|und|oder|with|without|for|and|or|con|sin|para|y)\s|[&+]|\([^)]*\)$/;
const QUANTITY_PREFIX = new RegExp(
	`^(\\d+(?:[.,]\\d+)?\\s*(?:${MEASURE.source}|(?:${PACKAGING.source})(?!\\s+(?:${NO_CONTENTS.source})))?)\\s+(?:of\\s+(?=\\S))?(\\S.*)$`,
	'i',
);

// The unit follows the digits directly ("2kg") or after a space ("2 kg").
const SPANISH_UNIT =
	/[\d\s](?:kg|g|ml|l|kilos?|paquetes?|latas?|botellas?|bolsas?|cajas?|botes?|frascos?|docenas?|litros?)$/i;

// Lowercase only, so a brand such as "2 kg De Cecco Spaghetti" keeps its name.
const SPANISH_CONNECTOR = /^de\s+(?=\S)/;

export function parseShoppingInput(text: string): { name: string; quantity: string | null } {
	const value = text.trim();
	const match = QUANTITY_PREFIX.exec(value);
	if (!match?.[1] || !match[2]) return { name: value, quantity: null };
	const quantity = match[1].replace(/\s+/g, ' ').trim();
	// A digit run longer than the server limit is a name, not an amount (else 400 quantity_invalid).
	if (quantity.length > QUANTITY_MAX) return { name: value, quantity: null };
	const name = match[2].trim();
	return {
		name: SPANISH_UNIT.test(quantity) ? name.replace(SPANISH_CONNECTOR, '') : name,
		quantity,
	};
}
