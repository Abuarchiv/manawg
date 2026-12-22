import type { ExpenseCategory } from '@/features/expenses/expense-categories';
import type { GlyphName } from '~/components/glyph';

/** Word beginnings in German, English and Spanish; the first match wins. */
type Rule<T> = readonly [T, RegExp];

const word = (starts: string) => new RegExp(`(?:^|[^\\p{L}])(?:${starts})`, 'iu');
/** German puts the telling part last („Haustürschlüssel“), so these match inside a word too. */
const part = (parts: string) => new RegExp(parts, 'iu');

const CHORES: Rule<GlyphName>[] = [
	['toilet', part('klo(?!p)|toilet|\\bwc\\b|váter|inodoro')],
	['bathtub', part('^bad|badezimmer|\\bbad\\b|bath|dusche|shower|baño|ducha')],
	['recycle', part('altglas|altpapier|pfand|recycl|recicla')],
	['trash', part('müll|abfall|tonne|trash|rubbish|garbage|\\bbins?\\b|basura')],
	['forkKnife', part('spülmasch|geschirr|abwasch|dish|platos|lavavajillas')],
	['washingMachine', part('wäsche|wasch|lavadora|laundry|colada|ropa')],
	['oven', part('ofen|\\bherd|oven|stove|horno')],
	['snowflake', part('kühlschrank|gefrier|fridge|freezer|nevera')],
	['frameCorners', part('fenster|spiegel|window|mirror|ventana|espejo')],
	['cookingPot', part('küche|kitchen|cocina')],
	['plant', part('pflanz|blumen|gießen|garten|plant|garden|jardín')],
	['bed', part('bett|\\bbeds?\\b|cama|sheets')],
	['pawPrint', part('\\bhund(?!ert)|katze|\\bdog|\\bcat\\b|litter|perro|gato')],
	['drop', part('wisch|mop|frega')],
];

const EXPENSES: Rule<GlyphName>[] = [
	['lightning', part('strom|electric|\\bluz\\b|energiekosten')],
	['treeEvergreen', part('weihnacht|christmas|navidad')],
	['wifiHigh', part('internet|wlan|wifi|wi-fi')],
	['drop', part('wasserrechnung|\\bwasser\\b|\\bwater\\b|\\bagua\\b')],
	['forkKnife', part('pizza|\\bessen\\b|restaurant|döner|sushi|dinner|lunch|cena|comida')],
];

const CATEGORIES: Record<ExpenseCategory, GlyphName> = {
	groceries: 'basket',
	household: 'sprayBottle',
	housing: 'houseLine',
	leisure: 'confetti',
	transport: 'car',
	other: 'receipt',
};

export const AISLES = [
	'produce',
	'bakery',
	'chilled',
	'meat',
	'frozen',
	'drinks',
	'household',
	'other',
] as const;
export type Aisle = (typeof AISLES)[number];

export const AISLE_GLYPHS: Record<Aisle, GlyphName> = {
	produce: 'carrot',
	bakery: 'bread',
	chilled: 'cheese',
	meat: 'fish',
	frozen: 'snowflake',
	drinks: 'beerBottle',
	household: 'sprayBottle',
	other: 'package',
};

const SHOPPING: Rule<Aisle>[] = [
	[
		'household',
		part(
			'papier(?!en)|küchenrolle|taschent|toilet roll|toilet paper|kitchen roll|paper towel|tissues|teelicht|kaffeefilter|tea ?towel|spülmittel|spüli|schwamm|schwämme|müllbeutel|müllsäcke|reiniger|waschmittel|waschpulver|weichspüler|seife|shampoo|duschgel|sonnencreme|sun ?cream|zahnpasta|zahnbürst|deo|batterie|glühbirne|kerze|alufolie|backpapier|washing-up|dishwasher|detergent|cleaner|soap|sponge|tooth|batteries|light bulb|bin bags|papel|jabón|champú|detergente|lavavajillas|esponja|bolsas de basura|pilas|velas',
		),
	],
	[
		'other',
		part(
			'toaster|gebäck|gewürz|pfeffer(?!oni)|tomatenmark|passiert|dose|konserve|getrocknet|kartoffelchips|ketchup|erdnussbutter|peanut|kokosmilch|coconut milk',
		),
	],
	[
		'frozen',
		part('tiefkühl|tk-|gefror|frozen|congelad|speiseeis|eiscreme|eiswürfel|ice cream|helado'),
	],
	['frozen', word('eis(?!\\p{L})|tk ')],
	[
		'produce',
		part('weintraube|aguacate|limones|fleischtomate|repollo|kürbis|squash|pumpkin|calabaza'),
	],
	['drinks', part('(?:wein|bier|saft|wasser|limo|tee|kaffee|sekt|milchshake)(?!\\p{L})')],
	[
		'drinks',
		word(
			'cola|sprudel|espresso|beer|wine|water(?!mel)|juice|coffee|tea(?!\\p{L})|cerveza|vino|agua(?!cate)|zumo|café|té(?!\\p{L})|refresco',
		),
	],
	['bakery', part('brot(?!aufstrich)|brötchen|toast|baguette|croissant|brezel|bread|bagel')],
	['bakery', word('rolls|pan(?!\\p{L})|barra de pan')],
	[
		'meat',
		part(
			'fleisch|wurst|würst|hähnchen|hackfl|schinken|salami|speck|lachs|fisch|garnelen|chicken|beef|bacon|sausage|salmon|fish|pollo|carne|jamón|pescado|atún',
		),
	],
	['meat', word('ham(?!\\p{L})|hack(?!\\p{L})|mince')],
	[
		'chilled',
		part(
			'milch|käse|joghurt|butter|sahne|quark|mozzarella|tofu|hummus|feta|brie|parmesan|milk|cheese|yogh?urt|cream|leche(?!uga)|queso|yogur|mantequilla|huevos',
		),
	],
	['chilled', word('eier(?!\\p{L})|eggs?(?!\\p{L})|skyr')],
	[
		'produce',
		part(
			'tomate|gurke|salat|zwiebel|kartoffel|paprika|möhre|karotte|apfel|äpfel|banane|zitrone|orange|birnen|avocado|beere|traube|champignon|knoblauch|ingwer|zucchini|aubergine|spinat|brokkoli|blumenkohl|lauch|melone|obst|gemüse|kräuter|petersilie|basilikum|cucumber|lettuce|onion|potato|pepper|carrot|apple|banana|lemon|berr|grape|mushroom|garlic|ginger|spinach|broccoli|fruit|naranja|fresa|pepino|lechuga|cebolla|patata|zanahoria|manzana|plátano|limón|verdura',
		),
	],
	[
		'produce',
		word('mango|kiwi|limetten?|limes?(?!\\p{L})|pilze|birne|pears?|leeks?|peras|ajo(?!\\p{L})'),
	],
];

const GUESSES: Rule<ExpenseCategory>[] = [
	['groceries', part('einkauf|supermarkt|lebensmittel|grocer|supermercado|la compra')],
	['groceries', word('rewe|lidl|aldi|edeka|penny|netto|kaufland|mercadona|tesco')],
	['housing', part('miete|strom|internet|wlan|nebenkosten|rundfunk|electric|alquiler')],
	['housing', word('gas(?!\\p{L})|rent(?!\\p{L})|wifi|luz(?!\\p{L})|gez(?!\\p{L})')],
	[
		'household',
		part('putzmittel|spülmittel|klopapier|toilettenpapier|waschmittel|cleaning|limpieza'),
	],
	['leisure', part('pizza|restaurant|kino|konzert|cinema|concert|cena')],
	['transport', part('benzin|taxi|fahrkarte|parkticket|fuel|gasolina')],
	['transport', word('uber(?!\\p{L})|bahn(?!\\p{L})|tanken')],
];

function match<T>(rules: Rule<T>[], text: string): T | undefined {
	return rules.find(([, pattern]) => pattern.test(text))?.[0];
}

export function choreGlyph(title: string): GlyphName {
	return match(CHORES, title) ?? 'broom';
}

export function expenseGlyph(description: string, category: ExpenseCategory): GlyphName {
	return match(EXPENSES, description) ?? CATEGORIES[category] ?? 'receipt';
}

export function categoryGlyph(category: ExpenseCategory): GlyphName {
	return CATEGORIES[category];
}

export function shoppingAisle(name: string): Aisle {
	return match(SHOPPING, name) ?? 'other';
}

/** A starting category from the words of the description, for people without a matching expense. */
export function guessCategory(description: string): ExpenseCategory {
	return match(GUESSES, description) ?? 'other';
}
