import type { Catalog } from '../catalog';
import type de from '../de/statement';

export default {
	page: {
		previousMonth: 'Poprzedni miesiąc, {month}',
		nextMonth: 'Następny miesiąc, {month}',
		asPdf: 'Zapisz jako PDF',
		loading: 'Wczytywanie bilansu',
		boundary: {
			title: 'Bilans chwilowo się nie wczytuje',
		},
	},
	view: {
		empty:
			'{current, select, yes {{month}: nie ma jeszcze wydatków} other {{month}: brak wydatków}}',
		total: 'Wspólne wydatki',
		categories: 'Wydatki według kategorii',
		count: '{count, plural, one {# wydatek} few {# wydatki} many {# wydatków} other {# wydatku}}',
		yourShare: 'Twój udział, {month}',
		youPaid: 'Zapłacone przez ciebie',
		youOwe: 'Łącznie do oddania',
		youGet: 'Łącznie do odebrania',
		open: 'Do zapłaty ze wszystkich miesięcy',
		asOf: 'Stan na {date}',
		transfer:
			'{from, select, you {Ty} other {{fromName}}} → {to, select, you {ty} other {{toName}}}',
		openHint: 'Po tych płatnościach wszystko będzie rozliczone.',
		settled: 'Wszystko rozliczone',
		payers: 'Kto płacił',
		you: 'Ty',
		share: 'Udział {amount}',
		showAll: 'Pokaż wszystkie ({count, number})',
		showLess: 'Pokaż mniej',
	},
	document: {
		pdfFilename: 'ManaWG-bilans-{month}.pdf',
		formerMember: 'Były członek',
		statementNumber: 'Bilans',
		period: 'Okres',
		preparedFor: 'Przygotowano dla',
		periodRange: '{start} – {end}',
		eyebrow: 'Bilans miesięczny: {wgName}',
		total: 'Razem',
		expenses: 'Wydatki',
		yourShare: 'Twój udział',
		status: 'Status',
		statusEmpty: 'Brak wydatków',
		statusSettled: 'Rozliczone',
		statusOpen: 'Do zapłaty',
		balances: 'Salda',
		splitBetween:
			'Podział na {count, plural, one {# osobę} few {# osoby} many {# osób} other {# osoby}}',
		person: 'Osoba',
		paid: 'Zapłacone',
		share: 'Udział',
		balance: 'Otwarte',
		balancesHint:
			'Kolumny Zapłacone i Udział dotyczą okresu: {month}. Otwarte pokazuje stan na {date}, ze wszystkich miesięcy i walut.',
		balanceSettled: 'rozliczone',
		you: 'ty',
		settlement: 'Rozliczenie',
		settlementHint:
			'Najprościej: {count, plural, one {jeden przelew} few {# przelewy} many {# przelewów} other {# przelewu}} i wszystko jest rozliczone.',
		transferTo: '→',
		categories: 'Kategorie',
		categoryShare: '{share, number}%',
		category: {
			groceries: 'Spożywcze',
			household: 'Dom',
			housing: 'Mieszkanie',
			leisure: 'Rozrywka',
			transport: 'Transport',
			other: 'Inne',
		},
		allExpenses: 'Wszystkie wydatki',
		entriesByDate:
			'{count, plural, one {# wpis} few {# wpisy} many {# wpisów} other {# wpisu}}, według daty',
		date: 'Data',
		description: 'Opis',
		from: 'Płaci',
		amount: 'Kwota',
		sum: 'Razem',
		howWeCalculate: 'Jak liczymy',
		howWeCalculateBody:
			'Każdy wydatek jest dzielony tak, jak został wpisany. Otwarte to wszystko, co nie jest jeszcze rozliczone, ze wszystkich miesięcy i po potwierdzonych płatnościach. Wartość dodatnia oznacza pieniądze do odebrania.',
		note: 'Uwaga',
		noteBody:
			'To zestawienie nie jest fakturą w rozumieniu przepisów podatkowych. Paragony i zdjęcia znajdziesz przy każdym wydatku w aplikacji. Eksport do CSV jest w ustawieniach.',
	},
} satisfies Catalog<typeof de>;
