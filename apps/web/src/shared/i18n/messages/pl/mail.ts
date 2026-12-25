import type { Catalog } from '../catalog';
import type de from '../de/mail';

export default {
	shell: {
		linkFallback: 'Jeśli przycisk nie działa: {url}',
		legalNotice: 'Nota prawna',
		privacy: 'Polityka prywatności',
		changeSettings: 'Zmień ustawienia',
		unsubscribe: 'Zrezygnuj z e-maili',
	},
	welcome: {
		subject: 'Witaj w ManaWG',
		preheader: 'Trzy kroki i mieszkanie jest gotowe.',
		title: 'Twoje konto jest gotowe.',
		intro:
			'{named, select, yes {Cześć, {firstName}. } other {}}ManaWG trzyma w jednym miejscu wydatki, grafik sprzątania, zakupy i wydarzenia dla całego mieszkania.',
		stepCreate: 'Utwórz mieszkanie albo dołącz z zaproszeniem',
		stepInvite: 'Zaproś współlokatorów',
		stepFirstExpense: 'Dodaj pierwszy wydatek',
		button: 'Skonfiguruj mieszkanie',
		footer: 'Otrzymujesz tego e-maila, ponieważ masz nowe konto ManaWG.',
	},
	invitation: {
		subject: '{inviter} zaprasza cię do mieszkania {wgName}',
		title: '{inviter} zaprasza cię do mieszkania {wgName}.',
		eyebrow: 'Zaproszenie',
		preheader:
			'{count, plural, one {W mieszkaniu jest już jedna osoba.} few {W mieszkaniu są już # osoby.} many {W mieszkaniu jest już # osób.} other {W mieszkaniu jest już # osoby.}}',
		captionOne: '{name} już tu mieszka.',
		captionMany: '{names} już tu mieszkają.',
		captionMore:
			'{count, plural, one {{names} i jeszcze # osoba już tu mieszkają.} few {{names} i jeszcze # osoby już tu mieszkają.} many {{names} i jeszcze # osób już tu mieszka.} other {{names} i jeszcze # osoby już tu mieszka.}}',
		button: 'Przyjmij zaproszenie',
		footer:
			'Link jest ważny przez {days, plural, one {# dzień} few {# dni} many {# dni} other {# dnia}}. {inviter} – to od tej osoby mamy twój adres. Nie przechowujemy go po wysłaniu tego e-maila.',
	},
	reminder: {
		subject: '{amount} dla: {creditor}, nadal do zapłaty',
		title: 'Nadal do zapłaty dla: {creditor}.',
		amountLabel: 'Kwota do zapłaty',
		age: '{days, plural, =0 {Do zapłaty od dzisiaj.} one {Do zapłaty od jednego dnia.} few {Do zapłaty od # dni.} many {Do zapłaty od # dni.} other {Do zapłaty od # dnia.}}',
		netted:
			'Najnowsze pozycje. Płatności i wydatki w przeciwnym kierunku są już odliczone od kwoty powyżej.',
		oneClick: 'Po zapłaceniu zapisz płatność w aplikacji. Od razu zobaczy ją tam: {creditor}.',
		button: 'Otwórz wydatki',
		footer:
			'Przypomnienia od tej samej osoby przychodzą najwyżej raz na dwa dni i tylko wtedy, gdy masz je włączone.',
	},
	secondMember: {
		subject: '{wgName}: {name} mieszka teraz z tobą',
		preheader: 'Od teraz w mieszkaniu są dwie osoby.',
		title: '{name} mieszka teraz z tobą w mieszkaniu {wgName}.',
		body: 'Od teraz możecie razem prowadzić wydatki, grafik sprzątania i zakupy.',
		button: 'Otwórz mieszkanie',
		footer: 'Ten e-mail przychodzi tylko raz, gdy do twojego mieszkania dołącza druga osoba.',
	},
	soloInvite: {
		subject: '{wgName}: nadal jesteś tu bez współlokatorów',
		preheader: 'Wystarczy jeden link, żeby współlokatorzy dołączyli.',
		eyebrow: 'Zaproś',
		title: 'W mieszkaniu {wgName} nadal jesteś tylko ty.',
		body: 'Udostępnij link z zaproszeniem z aplikacji przez WhatsApp, Signal lub e-mail, a każdy będzie dodawać swoje wydatki.',
		button: 'Zaproś współlokatorów',
		footer: 'Ten e-mail przychodzi tylko raz, dzień po utworzeniu mieszkania.',
	},
	soloInviteFollowUp: {
		subject: '{wgName} wciąż czeka na twoich współlokatorów',
		preheader: 'Jedno stuknięcie otwiera WhatsApp z gotowym zaproszeniem.',
		title: 'W mieszkaniu {wgName} wciąż jesteś tylko ty.',
		body: 'ManaWG działa tylko ze współlokatorami: do wydatków i grafiku sprzątania potrzeba co najmniej dwóch osób. Przycisk otwiera WhatsApp z gotową wiadomością i twoim linkiem z zaproszeniem.',
		link: 'Wolisz Signal albo e-mail? Wyślij ten link: {url}',
		button: 'Zaproś przez WhatsApp',
		openFlat: 'Otwórz mieszkanie',
		footer: 'To drugie i ostatnie przypomnienie o tym mieszkaniu.',
	},
	accountDeleted: {
		subject: 'Twoje konto zostało usunięte',
		preheader: 'Twoje logowanie zostało usunięte.',
		title: 'Twoje konto zostało usunięte.',
		removed:
			'Usunęliśmy twoje logowanie oraz subskrypcje push i kalendarza. Twoje imię zostaje przy dotychczasowych wpisach w mieszkaniu, aby kwoty pozostałych osób nadal się zgadzały.',
		thanks: 'Dziękujemy za wspólny czas. W każdej chwili możesz utworzyć nowe konto.',
		footer: 'To ostatni e-mail od nas.',
	},
	moveOut: {
		subject: 'Twoja wyprowadzka z mieszkania {wgName}',
		preheaderOpen: 'Twoje otwarte salda na dzień wyprowadzki.',
		preheaderSettled: 'Wszystko rozliczone.',
		title: 'Wyprowadzasz się z mieszkania {wgName}.',
		intro:
			'Oto twoje ostatnie zestawienie z mieszkania {wgName}. Twoje wpisy zostają w mieszkaniu, aby kwoty pozostałych osób nadal się zgadzały.',
		settled: 'Nie masz otwartych sald. Wszystko jest rozliczone.',
		row: '{direction, select, owes {Dla: {name}} other {Od: {name}}}',
		settleUp:
			'Rozliczcie się bezpośrednio ze współlokatorami. W razie potrzeby admin mieszkania może przywrócić twój dostęp.',
		footer: 'Ten e-mail przychodzi tylko raz, po wyprowadzce z mieszkania.',
	},
	statement: {
		subject: 'Bilans za {month} jest gotowy',
		title: 'Bilans za {month} jest gotowy.',
		preheader:
			'{people, plural, one {# osoba} few {# osoby} many {# osób} other {# osoby}}, {expenses, plural, one {# wydatek} few {# wydatki} many {# wydatków} other {# wydatku}}, {status, select, settled {wszystko rozliczone} owed {należy ci się {amount}} multiple {otwarte kwoty w kilku walutach} other {masz do zapłaty {amount}}}.',
		segmentSettled: 'Wszystko rozliczone',
		segmentOwed: 'Należy ci się',
		segmentOwes: 'Do zapłaty',
		openAsOf: 'Do zapłaty, stan na {date}',
		total: 'Razem',
		expenses: 'Wydatki',
		share: 'Twój udział',
		transferFrom: 'od: {name}',
		transferTo: 'dla: {name}',
		viewStatement: 'Zobacz bilans',
		attached: 'Bilans w PDF jest w załączniku.',
		cadence: 'Raz w miesiącu, pierwszego dnia.',
	},
} satisfies Catalog<typeof de>;
