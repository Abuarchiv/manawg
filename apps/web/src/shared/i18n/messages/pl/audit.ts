import type { Catalog } from '../catalog';
import type de from '../de/audit';

/** Polish present tense changes with the person: second person for the reader's own rows. It avoids gendered past forms. */
const v = (you: string, other: string) => `{self, select, yes {${you}} other {${other}}}`;

export default {
	summary: '{actorName} {text}',
	absenceCreated: { feed: `${v('dodajesz', 'dodaje')} nieobecność.` },
	absenceUpdated: { feed: `${v('zmieniasz', 'zmienia')} nieobecność.` },
	absenceDeleted: { feed: `${v('usuwasz', 'usuwa')} nieobecność.` },
	announcementCommentCreated: { feed: `${v('piszesz', 'pisze')} odpowiedź.` },
	announcementCommentUpdated: { feed: `${v('edytujesz', 'edytuje')} odpowiedź.` },
	announcementCommentDeleted: {
		feed: `${v('usuwasz', 'usuwa')} odpowiedź{moderated, select, yes { jako admin} other {}}.`,
	},
	announcementReactionAdded: { feed: `${v('reagujesz', 'reaguje')}: „{reaction}”.` },
	announcementReactionRemoved: { feed: `${v('usuwasz', 'usuwa')} reakcję.` },
	announcementCreated: { feed: `${v('dodajesz', 'dodaje')} wpis na tablicy.` },
	announcementUpdated: {
		feed: `{change, select, resolved {${v('oznaczasz', 'oznacza')} wpis na tablicy jako załatwiony.} open {${v('otwierasz', 'otwiera')} ponownie wpis na tablicy.} other {${v('edytujesz', 'edytuje')} wpis na tablicy.}}`,
	},
	announcementDeleted: { feed: `${v('usuwasz', 'usuwa')} wpis na tablicy.` },
	calendarFeedCreated: { feed: `${v('tworzysz', 'tworzy')} kanał kalendarza.` },
	calendarFeedRotated: { feed: `${v('odnawiasz', 'odnawia')} kanał kalendarza.` },
	calendarFeedRevoked: { feed: `${v('unieważniasz', 'unieważnia')} kanał kalendarza.` },
	chatMessageCreated: { feed: `${v('wysyłasz', 'wysyła')} wiadomość na czacie.` },
	chatMessageEdited: { feed: `${v('edytujesz', 'edytuje')} wiadomość na czacie.` },
	chatMessageDeleted: { feed: `${v('usuwasz', 'usuwa')} wiadomość na czacie.` },
	choreCreated: { feed: `${v('dodajesz', 'dodaje')} zadanie do grafiku sprzątania: {title}.` },
	choreUpdated: { feed: `${v('zmieniasz', 'zmienia')} zadanie: {title}.` },
	choreDeleted: { feed: `${v('usuwasz', 'usuwa')} zadanie z grafiku sprzątania: {title}.` },
	choreCompleted: { feed: `${v('kończysz', 'kończy')} zadanie: {title}.` },
	choreCompletionUndone: { feed: `${v('cofasz', 'cofa')} wykonanie zadania: {title}.` },
	choreSkipped: { feed: `${v('pomijasz', 'pomija')} tę kolejkę zadania: {title}.` },
	eventCreated: { feed: `${v('dodajesz', 'dodaje')} wydarzenie „{title}”.` },
	eventUpdated: {
		feed: `{occurrence, select, cancel {${v('usuwasz', 'usuwa')} termin z serii „{title}”.} change {${v('zmieniasz', 'zmienia')} termin z serii „{title}”.} other {${v('zmieniasz', 'zmienia')} wydarzenie „{title}”.}}`,
	},
	eventDeleted: { feed: `${v('usuwasz', 'usuwa')} wydarzenie „{title}”.` },
	expenseCreated: { feed: `${v('dodajesz', 'dodaje')} wydatek: {description}.` },
	expenseUpdated: {
		feed: `${v('zmieniasz', 'zmienia')} wydatek: {description}{amountChange, select, yes { (z {from} na {to})} other {}}.`,
	},
	expenseDeleted: { feed: `${v('usuwasz', 'usuwa')} wydatek: {description}.` },
	expenseSplitSettled: { feed: `${v('rozliczasz', 'rozlicza')} udział w wydatku: {description}.` },
	expenseSplitReopened: {
		feed: `${v('otwierasz', 'otwiera')} ponownie udział w wydatku: {description}.`,
	},
	expenseDebtSettled: {
		feed: `${v('rozliczasz', 'rozlicza')} {count, plural, one {# otwarty udział} few {# otwarte udziały} many {# otwartych udziałów} other {# otwartego udziału}}.`,
	},
	expenseDebtSettledManual: {
		feed: '{self, select, yes {zapisujesz} other {zapisuje}} płatność na kwotę {amount}.',
	},
	expenseDebtSettledManualVoided: {
		feed: '{self, select, yes {cofasz} other {cofa}} płatność na kwotę {amount}.',
	},
	expenseReminderSent: {
		feed: `${v('wysyłasz', 'wysyła')} przypomnienie o zaległościach. Do: {debtorName}, na rzecz: {creditorName}.`,
	},
	importCompleted: {
		feed: `${v('importujesz', 'importuje')} {inserted, plural, one {# wydatek} few {# wydatki} many {# wydatków} other {# wydatku}}.`,
	},
	importUndone: {
		feed: `${v('cofasz', 'cofa')} import ({removed, plural, one {# wydatek} few {# wydatki} many {# wydatków} other {# wydatku}}).`,
	},
	inventoryCreated: { feed: `${v('dodajesz', 'dodaje')} do zapasów: {name}.` },
	inventoryUpdated: { feed: `${v('zmieniasz', 'zmienia')} w zapasach: {name}.` },
	inventoryDeleted: {
		feed: `${v('usuwasz', 'usuwa')} z zapasów {hasName, select, yes {rzecz: {name}} other {jedną rzecz}}.`,
	},
	inventoryConsumed: {
		feed: `${v('zużywasz', 'zużywa')} z zapasów: {name}, {quantity} {unitKey, select, piece {{count, plural, one {szt.} few {szt.} many {szt.} other {szt.}}} litre {L} kilogram {kg} roll {{count, plural, =1 {rolka} one {rolka} few {rolki} many {rolek} other {rolki}}} pack {{count, plural, =1 {opakowanie} one {opakowanie} few {opakowania} many {opakowań} other {opakowania}}} other {{unit}}}.`,
	},
	memberInvited: { feed: `${v('wysyłasz', 'wysyła')} zaproszenie e-mailem.` },
	memberJoined: { feed: `${v('dołączasz', 'dołącza')} do mieszkania z zaproszenia.` },
	memberReactivated: { feed: `${v('przywracasz', 'przywraca')} do mieszkania: {name}.` },
	memberDeactivated: { feed: `${v('oznaczasz', 'oznacza')} wyprowadzkę: {name}.` },
	memberRenamed: {
		feed: '{self, select, yes {{byOther, select, yes {zmieniasz imię „{before}” na „{after}”.} other {zmieniasz swoje imię (wcześniej: {before}).}}} other {{byOther, select, yes {zmienia imię „{before}” na „{after}”.} other {zmienia swoje imię (wcześniej: {before}).}}}}',
	},
	memberAdminTransferred: {
		feed: `${v('przekazujesz', 'przekazuje')} rolę admina. Nowy admin: {name}.`,
	},
	memberAccountDeletionRequested: {
		feed: `${v('prosisz', 'prosi')} o usunięcie konta i ${v('wyprowadzasz', 'wyprowadza')} się.{hasNewAdmin, select, yes { Nowy admin: {newAdminName}.} other {}}`,
	},
	notificationSettingsUpdated: {
		feed: `${v('zmieniasz', 'zmienia')} ustawienia powiadomień.`,
	},
	notificationPushSubscribed: { feed: `${v('włączasz', 'włącza')} Web Push.` },
	notificationPushUnsubscribed: { feed: `${v('wyłączasz', 'wyłącza')} Web Push.` },
	recurringCreated: {
		feed: `${v('zapisujesz', 'zapisuje')} szablon stałej opłaty: {description}.`,
	},
	recurringPaused: { feed: `${v('wstrzymujesz', 'wstrzymuje')} stałą opłatę: {description}.` },
	recurringResumed: { feed: `${v('wznawiasz', 'wznawia')} stałą opłatę: {description}.` },
	recurringUpdated: {
		feed: `${v('zmieniasz', 'zmienia')} szablon stałej opłaty: {description}.`,
	},
	recurringDeleted: {
		feed: `${v('usuwasz', 'usuwa')} szablon stałej opłaty: {description}.`,
	},
	recurringCharged: {
		feed: '{description}: dodano automatycznie ze stałych opłat.',
	},
	recurringAutoPaused: {
		feed: 'Szablon stałej opłaty {description} wstrzymano automatycznie.',
	},
	recurringAdvanced: {
		feed: '{description}: utworzono z szablonu stałej opłaty.',
	},
	shoppingCreated: { feed: `${v('dodajesz', 'dodaje')} do listy zakupów: {title}.` },
	shoppingUpdated: { feed: `${v('zmieniasz', 'zmienia')}: {name}.` },
	shoppingBought: { feed: `${v('kupujesz', 'kupuje')}: {name}.` },
	shoppingReopened: { feed: `${v('przywracasz', 'przywraca')} na listę: {name}.` },
	shoppingDeleted: { feed: `${v('usuwasz', 'usuwa')} z listy zakupów: {name}.` },
	shoppingTripAnnounced: { feed: `${v('idziesz', 'idzie')} na zakupy.` },
	shoppingClearedBought: {
		feed: `${v('usuwasz', 'usuwa')} {count, plural, one {# kupioną rzecz} few {# kupione rzeczy} many {# kupionych rzeczy} other {# kupionej rzeczy}}.`,
	},
	wgCreated: { feed: `${v('tworzysz', 'tworzy')} mieszkanie.` },
	wgUpdated: { feed: `${v('zmieniasz', 'zmienia')} ustawienia mieszkania.` },
	wgInviteCreated: { feed: `${v('tworzysz', 'tworzy')} zaproszenie.` },
	wgInviteRevoked: { feed: `${v('unieważniasz', 'unieważnia')} zaproszenie.` },
	timeline: {
		system: 'System',
		shoppingBought: 'Kupiono: {name}',
		shoppingAdded: 'Dodano: {name}',
		choreDone: 'Zrobione: {title}',
		recurringFromTemplate: 'Dodano ze stałych opłat: {description}',
		recurringCreated: 'Dodano do stałych opłat: {description}',
		absenceAway:
			'{self, select, yes {jesteś} other {jest}} poza domem {length, select, day {({range})} other {w terminie {range}}}.',
	},
	detail: {
		withImage: 'ze zdjęciem',
		splitCount:
			'podział na {count, plural, one {# osobę} few {# osoby} many {# osób} other {# osoby}}',
		everyDays:
			'{days, plural, =1 {codziennie} one {co # dzień} few {co # dni} many {co # dni} other {co # dnia}}',
		everyMonths:
			'{months, plural, =1 {co miesiąc} one {co # miesiąc} few {co # miesiące} many {co # miesięcy} other {co # miesiąca}}',
		nextDue: 'następny termin {date}',
		renamed: '„{before}” to teraz „{after}”',
		currencyChanged: 'waluta {before} → {after}',
		timeZoneChanged: 'strefa czasowa {before} → {after}',
	},
} satisfies Catalog<typeof de>;
