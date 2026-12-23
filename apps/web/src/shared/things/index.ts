import { SIZES } from './sizes';

/**
 * Photos of everyday objects stand for chores, groceries and expenses instead of icons. People
 * type free text in German, English or Spanish, so the object is found by keyword. Order matters:
 * the more specific word comes first ("Klopapier" before "Klo", "Spülmittel" before "spülen").
 *
 * The photos are `public/things/<name>.webp`; their sources are in `public/things/CREDITS.md`.
 */
export type Thing = keyof typeof SIZES;
type Rule = readonly [thing: Thing, words: RegExp];

const CHORES: readonly Rule[] = [
	['toilet', /\bklo\b|\bwc\b|toilet|inodoro/],
	['fridge', /kuhlschrank|gefrier|fridge|freezer|nevera|frigorifico|refrigerador/],
	['yellowbin', /gelbe[nr]? (tonne|sack)|plastik|plastic|recycling|reciclaje|plastico/],
	['bluebin', /papier|blaue tonne|\bpaper|\bpapel/],
	['greenbin', /\bbio|kompost|compost|\borganic/],
	['trashbag', /mull|abfall|\btonnen?\b|trash|garbage|rubbish|\bbins?\b|basura/],
	['box', /karton|pappe|cardboard|carton/],
	['crate', /pfand|leergut|altglas|flasche|bottle|vidrio|botella|envase/],
	['vacuum', /saug|vacuum|hoover|aspira/],
	['duck', /dusche|wanne|shower|bathtub|ducha|banera/],
	['mop', /(?<!z)wisch|\bmop|boden|floor|fregar|suelo|trapear/],
	['spray', /\bbad\b|badezimmer|bathroom|\bbano|fenster|spiegel|window|mirror|ventana|espejo/],
	['dishes', /kuche|geschirr|spul|abwasch|kitchen|dish|washing up|\bsink\b|cocina|platos|vajilla/],
	['brush', /\bherd|ofen|stove|\boven|horno/],
	['washing', /waschmaschine|trockner|washing machine|\bdryer|lavadora|secadora/],
	['radiator', /heizung|thermostat|radiator|radiador/],
	['laundry', /wasche|waschen|handtuch|bettzeug|laundry|\bwash|towel|\bropa|colada/],
	['iron', /bugel|\biron|planch/],
	['wateringcan', /blume|pflanze|giess|garten|balkon|plant|flower|garden|balcony|regar|jardin/],
	['broom', /kehr|\bfeg|flur|treppe|keller|sweep|hall|stairs|barrer|escalera|pasillo/],
	['pan', /koch|\bcook|cocinar/],
	['tote', /einkauf|groceries|shopping|compra/],
	['spray', /putz|staub|reinig|clean|\bdust|limpi/],
];

const GROCERIES: readonly Rule[] = [
	['toiletpaper', /klopapier|toilettenpapier|toilet (paper|roll)|loo roll|papel higienico/],
	['toothpaste', /zahnpasta|zahncreme|toothpaste|pasta de dientes|dentifric/],
	['toothbrush', /zahnburste|toothbrush|cepillo de dientes/],
	['dishsoap', /spulmittel|\bspuli\b|seife|dish soap|washing.up liquid|\bsoap|lavavajillas|jabon/],
	['sponge', /schwamm|sponge|esponja|estropajo/],
	['trashbag', /mullbeutel|mullsack|(bin|trash|garbage) (bag|liner)|bolsas de basura/],
	['tissue', /taschentuch|tissue|panuelo/],
	['detergent', /waschmittel|weichspuler|detergent|softener|suavizante/],
	['shampoo', /shampoo|duschgel|haarspulung|conditioner|shower gel|champu|gel de ducha/],
	['spray', /reiniger|putzmittel|cleaner|limpiador/],
	['detergent', /spulmaschine|\btabs?\b|dishwasher|lavaplatos/],
	[
		'oatmilk',
		/(hafer|soja|mandel)(milch|drink)|(oat|soy|almond) ?(milk|drink)|(leche|bebida) de (avena|soja|almendra)/,
	],
	['chocolate', /schoko|chocolat/],
	['milk', /milch|sahne|\bmilk|\bcream\b|\bleche|\bnata\b/],
	['yoghurt', /joghurt|quark|skyr|yog|musli|muesli|granola/],
	['butter', /(?<!nuss|peanut )butter|margarine|mantequilla/],
	['cheese', /kase|parmesan|mozzarella|gouda|\bfeta|cheese|queso/],
	['eggs', /\beier\b|\bei\b|\beggs?\b|huevo/],
	['bread', /brot|toast|baguette|bread|\brolls\b|\bpan\b/],
	['bananas', /banan|platano/],
	['apple', /apfel|(?<!pine)apple|manzana/],
	['orange', /orange|mandarine|clementine|naranja|mandarina/],
	['grapes', /traube|\bgrapes?\b|\buvas?\b/],
	['tomatoes', /tomat/],
	['potatoes', /kartoffel|potato|patata(?!s fritas)|\bpapas\b/],
	['onions', /zwiebel|onion|cebolla/],
	['garlic', /knoblauch|garlic|\bajos?\b/],
	['cucumber', /gurke|cucumber|pepino/],
	['mushroom', /pilz|champignon|mushroom|champinon|\bsetas?\b/],
	['carrot', /karotte|mohre|carrot|zanahoria/],
	['lemon', /zitrone|limette|lemon|\blimes?\b|limon/],
	['avocado', /avocado|aguacate/],
	['salad', /salat|spinat|rucola|lettuce|spinach|salad|lechuga|espinaca/],
	['pepper', /paprika|(bell|red|green|yellow) pepper|\bpeppers\b|pimiento/],
	['flour', /mehl|\bflour|harina/],
	['salt', /\bsalz\b|\bpfeffer\b|gewurz|zucker|\bsalt\b|spice|\bsugar|\bsal\b|especia|azucar/],
	['pasta', /nudel|pasta|spaghetti|penne|noodle|fideos/],
	['rice', /\breis\b|\brice\b|\barroz/],
	['coffee', /kaffee|espresso|coffee|\bcafe\b/],
	['oil', /\bol\b|olivenol|rapsol|sonnenblumenol|\boil\b|aceite/],
	['fish', /fisch|lachs|\bfish|salmon|pescado/],
	['meat', /fleisch|steak|\bhack|\bmeat\b|\bbeef\b|\bmince|\bcarne/],
	['honey', /honig|honey|\bmiel\b/],
	['jam', /marmelade|konfiture|\bjam\b|mermelada/],
	['cookies', /keks|cookie|biscuit|galleta/],
	['chips', /chips|crisps|patatas fritas/],
	['icecream', /\beis\b|eiscreme|ice ?cream|helado/],
	['wine', /wein\b|\bsekt\b|prosecco|\bwine\b|\bvino\b/],
	['beer', /\bbier|radler|\bbeer|cerveza/],
	['can', /\bcola\b|\blimo|energy|\bdosen?\b|\bsoda\b|refresco/],
	['water', /wasser|sprudel|\bwater\b|\bagua\b/],
	['popcorn', /popcorn|palomitas/],
	['pizza', /pizza/],
	['bulb', /gluhbirne|bulb|bombilla/],
	['candle', /kerze|candle|\bvelas?\b/],
];

const EXPENSES: readonly Rule[] = [
	['bulb', /strom|electric|energi|\bpower\b|\bluz\b/],
	['router', /internet|wlan|wi-?fi|\bdsl\b|telekom|vodafone|\bo2\b|broadband/],
	['keys', /miete|kaution|schlussel|\brent\b|deposit|alquiler|fianza|llave/],
	['radiator', /heiz|thermostat|heating|radiator|calefaccion/],
	['kettle', /\bgas\b|nebenkosten|utilities/],
	['washing', /waschmaschine|trockner|washing machine|\bdryer|lavadora|secadora/],
	['wrench', /handwerk|reparat|repair|installateur|klempner|plumber|fontanero|electricista/],
	['plant', /pflanze|blume|\bplants?\b|flower|\bflor/],
	['remote', /netflix|disney|spotify|streaming|rundfunk|\bgez\b/],
	['cheese', /raclette|fondue/],
	['popcorn', /kino|cinema|movie|\bfilm|\bcine\b/],
	['gift', /geschenk|geburtstag|\bgift|birthday|regalo|cumple/],
	['disco', /party|konzert|concert|\bclub\b|silvester|festival|fiesta/],
	['bowling', /bowling|kegeln|bolos/],
	['burger', /burger|mcdonald/],
	['fries', /doner|kebab|pommes|imbiss|takeaway|\bfries\b/],
	['sushi', /sushi/],
	['bowl', /restaurant|\bessen|mittag|dinner|lunch|\bcomida|\bcena\b|lieferando/],
	['coffeecup', /\bcafe\b|fruhstuck|brunch|breakfast|desayuno/],
	['shampoo', /^dm\b|rossmann|\bmuller\b|drogerie|drugstore|pharmacy|farmacia|apotheke/],
	['sofa', /mobel|ikea|sofa|couch|furniture|mueble/],
	['duck', /dusch|\bbad\b|\bbath|shower|ducha/],
	['drill', /baumarkt|\bobi\b|bauhaus|hornbach|bohr|\bdrill\b|hardware|ferreteria/],
	['travelbag', /reise|urlaub|\bbahn\b|\bzug\b|\btrip\b|travel|holiday|\bviaje|vacacion/],
	['box', /paket|versand|amazon|umzug|shipping|mudanza|envio/],
	['pan', /pfanne|\btopf|kuche|kitchen|cocina/],
	['netbag', /wochenmarkt|farmers|\bbio/],
	[
		'tote',
		/einkauf|supermarkt|lebensmittel|\brewe\b|edeka|\blidl\b|\baldi\b|penny|\bnetto\b|kaufland|grocer|supermarket|tesco|sainsbury|walmart|mercadona|carrefour|\bsuper\b|\bcompra/,
	],
];

const EVENTS: readonly Rule[] = [
	['cake', /geburtstag|birthday|cumple/],
	['dice', /spiel|\bgames?\b|\bjuego/],
	['radiator', /heizung|heating|calefaccion/],
	['wrench', /schornstein|ableser|hausmeister|techniker|wartung|chimney|caretaker|technician/],
	['coffeecup', /kaffee|coffee|\bcafe\b|plenum|meeting|besprechung|treffen|reunion|\bjunta\b/],
	['travelbag', /\bbesuch|\bvisit|\bvisita|eltern|parents|padres/],
	['gift', /weihnacht|christmas|\bxmas|navidad|wichtel/],
];

const plain = (text: string) =>
	text.toLowerCase().replaceAll('ß', 'ss').normalize('NFD').replace(/\p{M}/gu, '');

const find = (rules: readonly Rule[], text: string): Thing | undefined => {
	const words = plain(text);
	return rules.find(([, pattern]) => pattern.test(words))?.[0];
};

export const choreThing = (title: string): Thing => find(CHORES, title) ?? 'gloves';
/** Undefined for groceries without a photo: the tile shows the first letter instead. */
export const groceryThing = (name: string): Thing | undefined => find(GROCERIES, name);
export const expenseThing = (title: string): Thing =>
	find(EXPENSES, title) ?? find(GROCERIES, title) ?? 'receipt';
/** Undefined for events without a photo. */
export const eventThing = (title: string): Thing | undefined =>
	find(EVENTS, title) ?? find(EXPENSES, title) ?? find(CHORES, title) ?? find(GROCERIES, title);

export const thingUrl = (thing: Thing) => `/things/${thing}.webp`;
export const thingRatio = (thing: Thing) => SIZES[thing][0] / SIZES[thing][1];

/** Width and height that make a flat pan and a tall bottle look equally big in a square of `box` pixels. */
export function fitThing(thing: Thing, box: number): { width: number; height: number } {
	const [width, height, covered] = SIZES[thing];
	const scale = Math.min(
		Math.sqrt((0.46 * box * box) / (width * height * Math.max(covered, 0.45))),
		(box * 1.04) / Math.max(width, height),
	);
	return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** Quiet ground behind a chore's photo; anything else sits on the neutral tile. */
const TONES: Partial<Record<Thing, string>> = {
	spray: 'lilac',
	dishes: 'mint',
	trashbag: 'steel',
	crate: 'sand',
	vacuum: 'sky',
	fridge: 'steel',
	laundry: 'mint',
	mop: 'sand',
	duck: 'sky',
	gloves: 'rose',
	toilet: 'sky',
	brush: 'lemon',
	iron: 'rose',
	wateringcan: 'leaf',
	broom: 'sand',
	pan: 'rose',
	tote: 'leaf',
	box: 'sand',
};
/** CSS colour for the ground behind a chore's photo. */
export const thingTone = (thing: Thing) => `var(--${TONES[thing] ?? 'secondary'})`;
