import type { Catalog } from '../catalog';
import type de from '../de/offline';
import failure from './offline-failure';

export default {
	failure,
	state: {
		reviewRequired: 'Wpis może być już zapisany, ale twoja ostatnia zmiana nie.',
		replayExpired: 'Wpis może być już zapisany, sprawdź w mieszkaniu.',
		invalidActionTime: 'Wpis może być już zapisany, sprawdź w mieszkaniu.',
		serverCheck: '{detail}',
		imageMissing: 'Zdjęcia nie ma już na tym urządzeniu.',
		imageRemoved: 'Zdjęcie do tego wpisu już nie istnieje.',
		recurringAdvance: 'Wydatek jest zapisany, następny termin stałej opłaty jeszcze nie.',
		reauth: 'Zaloguj się, a zostanie wysłane.',
		idempotency: 'Na razie się nie udało, próba zostanie ponowiona później.',
	},
	copy: {
		synced:
			'{count, plural, one {Wysłano # zmianę.} few {Wysłano # zmiany.} many {Wysłano # zmian.} other {Wysłano # zmiany.}}',
		remaining:
			'{count, plural, one {# zmiana jeszcze czeka.} few {# zmiany jeszcze czekają.} many {# zmian jeszcze czeka.} other {# zmiany jeszcze czeka.}}',
		syncedAndRemaining: '{synced} {remaining}',
		syncedOffline:
			'{count, plural, one {Wysłano # zmianę.} few {Wysłano # zmiany.} many {Wysłano # zmian.} other {Wysłano # zmiany.}}',
		replayUnsupported:
			'Ta przeglądarka nie może stąd nic wysłać. Otwórz ManaWG przez https w aktualnej przeglądarce.',
		nothingLeft: 'Wszystko wysłane.',
		nothingSynced: 'Nic jeszcze nie wysłano, wszystko pozostaje zapisane.',
		syncNotStarted: 'Nie udało się, wszystko pozostaje zapisane.',
	},
	summary: {
		verbatim: '{text}',
		shopping: { title: 'Lista zakupów', fallback: 'Nowa pozycja', itemFallback: 'Pozycja' },
		shoppingUpdate: '{bought, select, yes {Odhacz: {name}} other {Z powrotem na listę: {name}}}',
		announcement: { title: 'Tablica', fallback: 'Nowy wpis' },
		absence: { title: 'Grafik sprzątania', detail: 'Nieobecność' },
		chore: { title: 'Grafik sprzątania', fallback: 'Nowe zadanie' },
		choreComplete: { title: 'Grafik sprzątania', detail: 'Odhaczenie zadania' },
		expense: { title: 'Wydatki', fallback: 'Nowy wydatek' },
		expenseUpdate: { title: 'Zmieniony wydatek', fallback: 'Wydatek' },
		recurring: { title: 'Stałe opłaty', fallback: 'Nowa stała opłata' },
		recurringAdvance: { title: 'Stałe opłaty', detail: 'Następny termin' },
	},
	queue: {
		title: 'Niewysłane',
		waiting: 'Zostanie wysłane, gdy wróci połączenie.',
		meta: '{place}, {time}',
		send: 'Wyślij teraz',
		edit: 'Edytuj',
		editLabel: 'Edytuj: {name}',
		look: 'Sprawdź',
		lookLabel: '{name}: sprawdź w mieszkaniu',
		withoutPhoto: 'Wyślij bez zdjęcia',
		withoutPhotoLabel: '{name}: wyślij bez zdjęcia',
		discard: 'Odrzuć',
		discardLabel: 'Odrzuć: {name}',
		discardTitle: 'Odrzucić wpis?',
		discardBody: '„{name}” nie zostało wysłane i przepadnie.',
		keep: 'Zachowaj',
		draftExists: 'W formularzu jest coś niedokończonego. Najpierw to zapisz lub odrzuć.',
		storageBlocked: 'Twoja przeglądarka nie pozwala teraz na zapis.',
	},
} satisfies Catalog<typeof de>;
