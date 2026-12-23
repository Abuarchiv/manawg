import { SIZES } from './sizes';

/**
 * Photos of everyday objects stand for chores, groceries and expenses instead of icons. People
 * type free text in German, English or Spanish, so the object is found by keyword. Order matters:
 * the more specific word comes first ("Klopapier" before "Klo", "Spülmittel" before "spülen"),
 * and a word that is only wrong inside another one gets a boundary ("Beeren" is not beer).
 *
 * The photos are `public/things/<name>.webp` and, for large pictures, `public/things/large/<name>.avif`;
 * their sources are in `public/things/CREDITS.md`.
 */
export type Thing = keyof typeof SIZES;
type Rule = readonly [thing: Thing, words: RegExp];

const CHORES: readonly Rule[] = [
	['cat', /katze|\bcat\b|litter box|\bgato|arenero/],
	['dog', /\bhund|gassi|\bdog\b|\bperro/],
	['toilet', /\bklo\b|\bwc\b|toilet|inodoro/],
	['fridge', /kuhlschrank|gefrier|fridge|freezer|nevera|frigorifico|refrigerador/],
	['microwave', /mikrowelle|microwave|microondas/],
	['mokapot', /kaffeemaschine|espresso|coffee (machine|maker)|cafetera/],
	['kettle', /wasserkocher|kettle|hervidor/],
	['mailbox', /\bpost\b|briefkasten|\bmail\b|mailbox|letterbox|correo|buzon/],
	['shovel', /schnee|\bsnow|\bnieve/],
	['leaves', /\blaub|rasen|\bleaves\b|\blawn|\brake\b|hojas|cesped/],
	['yellowbin', /gelbe[nr]? (tonne|sack)|plastik|plastic|recycling|reciclaje|plastico/],
	[
		'bluebin',
		/(?<!klo|toiletten|kuchen|back)papier|blaue tonne|(?<!toilet |kitchen )\bpaper|\bpapel\b(?! higienico)/,
	],
	['greenbin', /\bbio|kompost|compost|\borganic/],
	['sofa', /sperrmull|bulky waste/],
	['trashbag', /mull(?!ers?\b)|abfall|\btonnen?\b|trash|garbage|rubbish|\bbins?\b|basura/],
	['box', /karton|pappe|cardboard|carton/],
	['crate', /pfand|leergut|altglas|flasche|bottle|vidrio|botella|envase/],
	['vacuum', /saug|teppich|carpet|vacuum|hoover|aspira/],
	['duck', /dusche|wanne|shower|bathtub|ducha|banera/],
	['spray', /\bbad\b|badezimmer|bathroom|\bbano|fenster|spiegel|window|mirror|ventana|espejo/],
	[
		'cloth',
		/(\b|ess|couch|kuchen|schreib)tisch|arbeitsplatte|\bstaub(?!saug)|\btable\b|counter|\bdust|\bmesa\b|encimera|\bpolvo/,
	],
	['mop', /(?<!z)wisch|\bmop|boden|floor|fregar el suelo|\bsuelo|trapear/],
	[
		'dishes',
		/kuche|geschirr|spul|abwasch|kitchen|dish|washing up|\bsink\b|waschbecken|fregadero|cocina|platos|vajilla/,
	],
	['brush', /\bherd|ofen|stove|\boven|horno/],
	['washing', /waschmaschine|trockner|washing machine|\bdryer|lavadora|secadora/],
	['radiator', /heizung|thermostat|radiator|radiador/],
	['towels', /handtuch|handtucher|\btowel|toalla/],
	['laundry', /wasche|waschen|bettzeug|laundry|\bwash|\bropa|colada/],
	['iron', /bugel|\biron|planch/],
	['wateringcan', /blume|pflanze|giess|garten|balkon|plant|flower|garden|balcony|regar|jardin/],
	['broom', /kehr|\bfeg|flur|treppe|keller|sweep|hall|stairs|barrer|escalera|pasillo/],
	['pan', /\bkoch|\bcook|cocinar/],
	['tote', /einkauf|groceries|shopping|compra/],
	['spray', /putz|reinig|clean|limpi/],
	['sofa', /aufraum|wohnzimmer|\bsofa|tidy|living room|ordenar|salon/],
];

const GROCERIES: readonly Rule[] = [
	['kitchenroll', /kuchenrolle|kuchenpapier|kitchen (roll|paper)|paper towel|papel de cocina/],
	['toiletpaper', /klopapier|toilettenpapier|toilet (paper|roll)|loo roll|papel higienico/],
	['toothpaste', /zahnpasta|zahncreme|toothpaste|pasta de dientes|dentifric/],
	['toothbrush', /zahnburste|toothbrush|cepillo de dientes/],
	['dishsoap', /spulmittel|\bspuli\b|dish soap|washing.up liquid|lavavajillas/],
	['soap', /seife|\bsoap|jabon/],
	['sponge', /schwamm|sponge|esponja|estropajo/],
	['trashbag', /mullbeutel|mullsack|(bin|trash|garbage) (bag|liner)|bolsas de basura/],
	['tissue', /taschentuch|tissue|panuelo/],
	['detergent', /waschmittel|weichspuler|detergent|softener|suavizante/],
	['shampoo', /shampoo|duschgel|haarspulung|conditioner|shower gel|champu|gel de ducha/],
	['tampons', /tampon|\bbinden\b|\bpads\b|sanitary|compresa/],
	['plaster', /pflaster|verband|band.?aid|plasters?\b|tirita/],
	['cloth', /lappen|spultuch|putztuch|microfib|mikrofaser|\bcloths?\b|bayeta|trapo/],
	['spray', /reiniger|putzmittel|entkalker|cleaner|descaler|limpiador/],
	['detergent', /spulmaschine|\btabs?\b|dishwasher|lavaplatos/],
	['dog', /\bhund|\bdog\b|\bperro/],
	['cat', /katze|\bcat\b|\bgato/],
	[
		'oatmilk',
		/(hafer|soja|mandel)(milch|drink)|(oat|soy|almond) ?(milk|drink)|(leche|bebida) de (avena|soja|almendra)/,
	],
	['chocspread', /nutella|schokocreme|nuss.?nougat|chocolate spread|crema de cacao/],
	['chocolate', /schoko|chocolat|kakao|cocoa/],
	['tin', /kokosmilch|coconut milk|leche de coco/],
	['milk', /milch|sahne|\bmilk|\bcream\b|\bleche|\bnata\b/],
	['yoghurt', /joghurt|quark|skyr|yog(h?urt|ur)/],
	['muesli', /musli|muesli|granola|cornflakes|cereal/],
	['muesli', /haferflocken|porridge|\boats?\b|avena/],
	['peanutbutter', /erdnuss(butter|mus|creme)|peanut butter|mantequilla de cacahuete|\btahin/],
	['butter', /butter|margarine|mantequilla/],
	['cheese', /kase|parmesan|mozzarella|gouda|\bfeta|cheese|queso/],
	['tofu', /\btofu|tempeh|seitan/],
	['eggs', /\beier\b|\bei\b|\beggs?\b|huevo/],
	['wrap', /\bwraps?\b|tortilla|fladenbrot|flatbread|\bpita/],
	['croissant', /croissant|hornchen|cruasan/],
	['bread', /brot|toast\b|baguette|bread|\brolls\b|\bpan\b/],
	['bananas', /banan|platano/],
	['juice', /\w*saft\b|\bjuice|\bzumo|\bjugo|smoothie/],
	['pineapple', /ananas|pineapple|\bpina\b/],
	['apple', /apfel(?!mus)|(?<!pine)apple|manzana/],
	['pear', /\bbirnen?\b|\bpears?\b|\bperas?\b/],
	['strawberry', /erdbeer|strawberr|fresa/],
	['blueberries', /(heidel|blau)beer|blueberr|arandano/],
	['raspberries', /beeren?\b|berr(y|ies)\b|frambuesa|\bbayas/],
	['mango', /\bmangos?\b/],
	['kiwi', /\bkiwis?\b/],
	['melon', /melone|melon\b|sandia/],
	['orange', /orange|mandarine|clementine|naranja|mandarina/],
	['grapes', /traube|\bgrapes?\b|\buvas?\b/],
	['tomatoes', /tomat/],
	['potatoes', /kartoffel|potato|patata(?!s fritas)|\bpapas\b/],
	['onions', /zwiebel|onion|cebolla/],
	['garlic', /knoblauch|garlic|\bajos?\b/],
	['ginger', /ingwer|ginger|jengibre/],
	['zucchini', /zucchini|courgette|calabacin/],
	['eggplant', /aubergine|eggplant|berenjena/],
	['broccoli', /brokkoli|broccoli|brocoli/],
	['cauliflower', /blumenkohl|cauliflower|coliflor/],
	['leek', /\blauch|\bporree|(?<!knob)lauch|\bleeks?\b|puerro/],
	[
		'basil',
		/basilikum|petersilie|koriander|schnittlauch|\bkrauter\b|basil\b|parsley|coriander|\bherbs?\b|albahaca|perejil/,
	],
	['corn', /\bmais\b|(?<!pop)corn\b|\bmaiz/],
	['cucumber', /gurke|cucumber|pepino/],
	['mushroom', /(?<!schimmel)pilz|champignon|mushroom|champinon|\bsetas?\b/],
	['carrot', /karotte|mohre|carrot|zanahoria/],
	['lemon', /zitrone|limette|lemon|\blimes?\b|limon/],
	['avocado', /avocado|aguacate/],
	['salad', /salat|spinat|rucola|lettuce|spinach|salad|lechuga|espinaca/],
	['pepper', /paprika|(bell|red|green|yellow) pepper|\bpeppers\b|pimiento/],
	['cinnamon', /\bzimt|cinnamon|canela/],
	['flour', /mehl|\bflour|harina/],
	['salt', /\bsalz\b|\bpfeffer\b|gewurz|zucker|\bsalt\b|spice|\bsugar|\bsal\b|especia|azucar/],
	['pasta', /nudel|pasta|spaghetti|penne|noodle|fideos/],
	['lentils', /linsen|lentil|lenteja/],
	['tin', /\bbohnen|kichererbse|chickpea|garbanzo|\bbeans?\b|frijol|alubia|konserve/],
	['rice', /\breis\b|\brice\b|\barroz/],
	['coffee', /kaffee|espresso|coffee|\bcafe\b/],
	['icedtea', /\bmate\b|eistee|iced tea|te helado|te frio/],
	['tea', /\btee\b|\w+tee\b|\btea\b|\bte\b|infusion/],
	['pesto', /\bpesto/],
	['ketchup', /ketchup|\bcurrysauce|barbecue sauce/],
	['mustard', /\bsenf|mustard|mostaza|\bmayo/],
	['soysauce', /soja(sosse|sauce)|soy sauce|salsa de soja/],
	['vinegar', /\bessig|balsamic|vinegar|vinagre/],
	['hummus', /hummus/],
	['oil', /\bol\b|olivenol|rapsol|sonnenblumenol|\boil\b|aceite/],
	['fish', /fisch|lachs|\bfish|salmon|pescado/],
	['chicken', /hahnchen|huhnchen|\bhuhn|\bpute|chicken|turkey|\bpollo/],
	['salami', /salami|aufschnitt|chorizo|cold cuts/],
	['ham', /schinken|\bham\b|\bspeck|bacon|jamon/],
	['sausages', /wurst|wurstchen|sausage|salchicha|bratwurst/],
	['meat', /fleisch|steak|\bhack|\bmeat\b|\bbeef\b|\bmince|\bcarne/],
	['honey', /honig|honey|\bmiel\b/],
	['jam', /marmelade|konfiture|\bjam\b|mermelada/],
	['cookies', /keks|platzchen|cookie|biscuit|galleta/],
	[
		'nuts',
		/\bnusse\b|nussmischung|mandeln|cashew|walnuss|erdnusse|\bnuts?\b|almond|nuez|nueces|cacahuete/,
	],
	['gummybears', /gummi|haribo|susskram|sussigkeit|\bsweets\b|\bcandy|gominola/],
	['chips', /chips|crisps|patatas fritas/],
	['icecream', /\beis\b|eiscreme|ice ?cream|helado/],
	['wine', /wein\b|\bsekt\b|prosecco|\bwine\b|\bvino\b/],
	['beer', /\bbier|radler|\bbeers?\b|cerveza/],
	['cocktail', /cocktail|aperol|\bspritz|\bgin\b|wodka|vodka/],
	['can', /\bcola\b|\blimo|energy|\bdosen?\b|\bsoda\b|refresco/],
	['water', /wasser|sprudel|\bwater\b|\bagua\b/],
	['popcorn', /popcorn|palomitas/],
	['pizza', /pizza/],
	['bulb', /gluhbirne|bulb|bombilla/],
	['candle', /kerze|adventskranz|candle|\bvelas?\b/],
	['battery', /batterie|\bakkus?\b|batter(y|ies)|\bpilas?\b/],
	['matches', /streichholz|matches\b|cerilla/],
	['lighter', /feuerzeug|lighter|mechero|encendedor/],
	['flowers', /\bblumen(strauss)?\b|flowers|\bflores/],
	['plant', /blumenerde|potting soil|tierra para/],
	['fries', /pommes|french fries/],
];

const EXPENSES: readonly Rule[] = [
	['powerstrip', /kabel|steckdose|\bcable|socket|extension (lead|cord)|enchufe/],
	['bulb', /strom|electric|energi|\bpower\b|\bluz\b|\blampen?\b|\blamps?\b|lampara/],
	['router', /internet|wlan|wi-?fi|\bdsl\b|telekom|vodafone|\bo2\b|broadband/],
	['keys', /miete|kaution|schlussel|\bkeys?\b|\brent\b|deposit|alquiler|fianza|llave/],
	['radiator', /heiz|thermostat|heating|radiator|calefaccion/],
	['kettle', /\bgas\b|nebenkosten|utilities/],
	['washing', /waschmaschine|trockner|washing machine|\bdryer|lavadora|secadora/],
	['wrench', /handwerk|reparat|repair|installateur|klempner|plumber|fontanero|electricista/],
	['flowers', /blumen(strauss)?\b|flowers|\bflores/],
	['plant', /pflanze|blumenerde|potting soil|\bplants?\b|\bplanta/],
	['christmastree', /weihnachtsbaum|tannenbaum|christmas tree|arbol de navidad/],
	['stethoscope', /tierarzt|\bvet\b|veterinari/],
	['cat', /katze|\bcat\b|\bgato/],
	['dog', /\bhund|\bdog\b|\bperro/],
	['paint', /\bfarbe|streichen|pinsel|\bpaint|pintura/],
	['disco', /spotify|apple music|\bmusik|\bmusic\b/],
	['remote', /netflix|disney|streaming|rundfunk|\bgez\b/],
	['cheese', /raclette|fondue/],
	['sausages', /grill|\bbbq|barbecue|barbacoa/],
	['cake', /(?<!pfann)kuchen\b|torte|\bcake|pastel|tarta/],
	['cocktail', /cocktail|\bbar\b/],
	['popcorn', /kino|cinema|movie|\bfilm|\bcine\b/],
	['gamepad', /playstation|xbox|nintendo|\bswitch\b|videospiel|video game|videojuego/],
	['dice', /\bspiel|brettspiel|\bgames?\b|\bjuego/],
	['gift', /geschenk|geburtstag|\bgift|birthday|regalo|cumple/],
	[
		'disco',
		/party|einweihung|\bfeier|housewarming|konzert|concert|\bclub\b|silvester|festival|fiesta/,
	],
	['beer', /getranke|kneipe|\bpub\b|\bdrinks\b|bebidas/],
	['bowling', /bowling|kegeln|bolos/],
	['burger', /burger|mcdonald/],
	['fries', /doner|kebab|pommes|imbiss|takeaway|\bfries\b/],
	['sushi', /sushi/],
	['icecream', /\beis\b|ice cream|helado/],
	['bowl', /restaurant|\bessen|mittag|dinner|lunch|\bcomida|\bcena\b|lieferando/],
	['coffeecup', /\bcafe\b|fruhstuck|brunch|breakfast|desayuno/],
	['plaster', /apotheke|pharmacy|farmacia|\barzt|doctor|medico/],
	['shampoo', /^dm\b|rossmann|^muller\b|drogerie|drugstore/],
	['sofa', /mobel|ikea|sofa|couch|furniture|mueble/],
	['microwave', /mikrowelle|microwave|microondas/],
	['toaster', /toaster|tostadora/],
	['kettle', /wasserkocher/],
	['fridge', /kuhlschrank|gefrier|fridge|freezer|nevera|frigorifico|refrigerador/],
	['broom', /\bbesen|\bbroom|escoba/],
	['vacuum', /staubsauger|vacuum|hoover|aspiradora/],
	['printer', /drucker|\bprinter|\btoner|impresora/],
	['mat', /teppich|\brug\b|carpet|alfombra/],
	['linen', /bettwasche|kissen|\bdecke\b|bed ?(linen|sheets)|pillow|duvet|sabanas/],
	['towels', /handtuch|handtucher|towel|toalla/],
	['duck', /dusch|\bbad\b|\bbath|shower|ducha/],
	[
		'drill',
		/baumarkt|\bobi\b|bauhaus|hornbach|bohr|werkzeug|schraub|\bregal|\bdrill\b|\btools?\b|\bshelf|hardware|ferreteria|herramienta/,
	],
	['swimring', /schwimm|freibad|\bstrand|badesee|\bpool|\bbeach|swimming|piscina|playa/],
	['fuel', /tanken|benzin|diesel|\bfuel|\bpetrol|gasolina/],
	['bike', /fahrrad|\brad\b|\bbike|bicycle|bicicleta/],
	['suitcase', /airbnb|hotel|hostel|\bflug|flight|vuelo/],
	['car', /\btaxi|\buber\b|\bbolt\b|parken|parking|carsharing|mietwagen|\bauto\b|\bcar\b|\bcoche/],
	['books', /\bbuch|bucher|\bbooks?\b|libro/],
	[
		'suitcase',
		/reise|urlaub|\w*bahn\b|\bzug\b|\w*ticket|\btrain|billete|\btrip\b|travel|holiday|\bviaje|vacacion/,
	],
	['box', /paket|paquete|versand|\bpost\b|porto|parcel|amazon|umzug|shipping|mudanza|envio/],
	['pan', /pfanne|\btopf|kuche(?!nrolle)|kitchen(?! (roll|towel))|cocina/],
	['netbag', /wochenmarkt|farmers|\bbio(?!mull|tonne|abfall)/],
	[
		'tote',
		/einkauf|supermarkt|lebensmittel|\brewe\b|edeka|\blidl\b|\baldi\b|penny|\bnetto\b|kaufland|grocer|supermarket|tesco|sainsbury|walmart|mercadona|carrefour|\bsuper(mercado)?\b|\bcompra/,
	],
];

const EVENTS: readonly Rule[] = [
	['cake', /geburtstag|birthday|cumple/],
	['football', /fussball|football|soccer|bundesliga|futbol/],
	['mat', /\byoga|pilates/],
	['dumbbell', /\bsport|fitness|\bgym\b|joggen|workout|gimnasio/],
	['books', /klausur|prufung|\buni\b|lernen|\bexam|study|estudiar|examen/],
	['toothbrush', /zahnarzt|dentist/],
	['stethoscope', /\barzt|doctor|medico/],
	['backpack', /wander|camping|zelt|\bhik(e|ing)|ausflug|excursion|senderismo/],
	['eastereggs', /\boster|easter|pascua/],
	['christmastree', /weihnacht|christmas|\bxmas|navidad/],
	['gift', /wichtel|secret santa|amigo invisible/],
	['tote', /flohmarkt|flea market|mercadillo/],
	['keys', /ubergabe|besichtigung|vermieter|landlord|viewing|casero/],
	['sofa', /casting/],
	['box', /einzug|auszug|\bmov(e|ing)\b/],
	['dice', /spiel|\bgames?\b|\bjuego/],
	['radiator', /heizung|heating|calefaccion/],
	[
		'wrench',
		/schornstein|zahler|ableser|meter read|\bcontador|hausmeister|techniker|wartung|chimney|caretaker|technician/,
	],
	['coffeecup', /kaffee|coffee|\bcafe\b|plenum|meeting|besprechung|treffen|reunion|\bjunta\b/],
	['suitcase', /\bbesuch|\bvisit|\bvisita|eltern|parents|padres/],
];

const plain = (text: string) =>
	// Upper case first: that spells the sharp s out as "ss".
	text.toUpperCase().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

const find = (rules: readonly Rule[], text: string): Thing | undefined => {
	const words = plain(text);
	return rules.find(([, pattern]) => pattern.test(words))?.[0];
};

export const choreThing = (title: string): Thing =>
	find(CHORES, title) ?? find(GROCERIES, title) ?? 'gloves';
/** Undefined for groceries without a photo. */
export const groceryThing = (name: string): Thing | undefined => find(GROCERIES, name);
export const expenseThing = (title: string): Thing =>
	find(EXPENSES, title) ?? find(GROCERIES, title) ?? 'receipt';
/** Undefined for events without a photo. */
export const eventThing = (title: string): Thing | undefined =>
	find(EVENTS, title) ?? find(EXPENSES, title) ?? find(CHORES, title) ?? find(GROCERIES, title);

/**
 * The photo for a thing drawn at `box` pixels. A small file may have only 330 pixels, enough for 100 on
 * a phone with three pixels per point; anything bigger takes the large file with up to 1200.
 */
export const thingUrl = (thing: Thing, box = 0) =>
	box > 100 ? `/things/large/${thing}.avif` : `/things/${thing}.webp`;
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
	cat: 'rose',
	dog: 'sky',
	microwave: 'steel',
	mokapot: 'sand',
	mailbox: 'lemon',
	shovel: 'sky',
	leaves: 'leaf',
	cloth: 'lilac',
	towels: 'mint',
	sofa: 'lemon',
};
/** CSS colour for the ground behind a chore's photo. */
export const thingTone = (thing: Thing) => `var(--${TONES[thing] ?? 'secondary'})`;
