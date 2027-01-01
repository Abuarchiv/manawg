import type { Catalog } from '../catalog';
import type de from '../de/audit';

/** Italian verbs change with the person: second person for the reader's own rows, third person otherwise. */
const v = (you: string, other: string) => `{self, select, yes {${you}} other {${other}}}`;

export default {
	summary: '{actorName} {text}',
	absenceCreated: { feed: `${v('hai', 'ha')} aggiunto un’assenza.` },
	absenceUpdated: { feed: `${v('hai', 'ha')} modificato un’assenza.` },
	absenceDeleted: { feed: `${v('hai', 'ha')} rimosso un’assenza.` },
	announcementCommentCreated: { feed: `${v('hai', 'ha')} scritto una risposta.` },
	announcementCommentUpdated: { feed: `${v('hai', 'ha')} modificato una risposta.` },
	announcementCommentDeleted: {
		feed: `${v('hai', 'ha')} rimosso una risposta{moderated, select, yes { come admin} other {}}.`,
	},
	announcementReactionAdded: { feed: `${v('hai', 'ha')} reagito con «{reaction}».` },
	announcementReactionRemoved: { feed: `${v('hai', 'ha')} rimosso una reazione.` },
	announcementCreated: { feed: `${v('hai', 'ha')} creato un post in bacheca.` },
	announcementUpdated: {
		feed: `${v('hai', 'ha')} {change, select, resolved {segnato come risolto un post in bacheca.} open {riaperto un post in bacheca.} other {modificato un post in bacheca.}}`,
	},
	announcementDeleted: { feed: `${v('hai', 'ha')} rimosso un post dalla bacheca.` },
	calendarFeedCreated: { feed: `${v('hai', 'ha')} creato il feed del calendario.` },
	calendarFeedRotated: { feed: `${v('hai', 'ha')} rinnovato il feed del calendario.` },
	calendarFeedRevoked: { feed: `${v('hai', 'ha')} revocato il feed del calendario.` },
	chatMessageCreated: { feed: `${v('hai', 'ha')} inviato un messaggio in chat.` },
	chatMessageEdited: { feed: `${v('hai', 'ha')} modificato un messaggio in chat.` },
	chatMessageDeleted: { feed: `${v('hai', 'ha')} eliminato un messaggio in chat.` },
	choreCreated: { feed: `${v('hai', 'ha')} aggiunto {title} al piano pulizie.` },
	choreUpdated: { feed: `${v('hai', 'ha')} modificato {title}.` },
	choreDeleted: { feed: `${v('hai', 'ha')} rimosso {title} dal piano pulizie.` },
	choreCompleted: { feed: `${v('hai', 'ha')} completato {title}.` },
	choreCompletionUndone: { feed: `${v('hai', 'ha')} annullato il completamento di {title}.` },
	choreSkipped: { feed: `${v('hai', 'ha')} saltato questo turno di {title}.` },
	eventCreated: { feed: `${v('hai', 'ha')} aggiunto l’evento «{title}».` },
	eventUpdated: {
		feed: `${v('hai', 'ha')} {occurrence, select, cancel {rimosso una data della serie «{title}».} change {modificato una data della serie «{title}».} other {modificato l’evento «{title}».}}`,
	},
	eventDeleted: { feed: `${v('hai', 'ha')} rimosso l’evento «{title}».` },
	expenseCreated: { feed: `${v('hai', 'ha')} aggiunto {description}.` },
	expenseUpdated: {
		feed: `${v('hai', 'ha')} modificato {description}{amountChange, select, yes { da {from} a {to}} other {}}.`,
	},
	expenseDeleted: { feed: `${v('hai', 'ha')} rimosso {description}.` },
	expenseSplitSettled: { feed: `${v('hai', 'ha')} saldato una quota di {description}.` },
	expenseSplitReopened: { feed: `${v('hai', 'ha')} riaperto una quota di {description}.` },
	expenseDebtSettled: {
		feed: `${v('hai', 'ha')} saldato {count, plural, one {# quota aperta} other {# quote aperte}}.`,
	},
	expenseDebtSettledManual: {
		feed: '{self, select, yes {hai} other {ha}} registrato un pagamento di {amount}.',
	},
	expenseDebtSettledManualVoided: {
		feed: '{self, select, yes {hai} other {ha}} stornato un pagamento di {amount}.',
	},
	expenseReminderSent: {
		feed: `${v('hai', 'ha')} inviato a {debtorName} un promemoria per gli importi da saldare con {creditorName}.`,
	},
	importCompleted: {
		feed: `${v('hai', 'ha')} importato {inserted, plural, one {# spesa} other {# spese}}.`,
	},
	importUndone: {
		feed: `${v('hai', 'ha')} annullato un’importazione ({removed, plural, one {# spesa} other {# spese}}).`,
	},
	inventoryCreated: { feed: `${v('hai', 'ha')} aggiunto {name} alle scorte.` },
	inventoryUpdated: { feed: `${v('hai', 'ha')} modificato {name} nelle scorte.` },
	inventoryDeleted: {
		feed: `${v('hai', 'ha')} rimosso {hasName, select, yes {{name}} other {un articolo}} dalle scorte.`,
	},
	inventoryConsumed: {
		feed: `${v('hai', 'ha')} preso {quantity} {unitKey, select, piece {{count, plural, =1 {pz} other {pz}}} litre {L} kilogram {kg} roll {{count, plural, =1 {rotolo} other {rotoli}}} pack {{count, plural, =1 {confezione} other {confezioni}}} other {{unit}}} di {name}.`,
	},
	memberInvited: { feed: `${v('hai', 'ha')} inviato un invito per e-mail.` },
	memberJoined: { feed: `${v('hai', 'ha')} accettato l’invito a entrare in casa.` },
	memberReactivated: { feed: `${v('hai', 'ha')} riammesso {name}.` },
	memberDeactivated: { feed: `${v('hai', 'ha')} segnato che {name} ha lasciato la casa.` },
	memberRenamed: {
		feed: '{self, select, yes {{byOther, select, yes {hai rinominato {before} in {after}.} other {hai cambiato il tuo nome (prima: {before}).}}} other {{byOther, select, yes {ha rinominato {before} in {after}.} other {ha cambiato il proprio nome (prima: {before}).}}}}',
	},
	memberAdminTransferred: {
		feed: `${v('hai', 'ha')} passato il ruolo di admin a {name}.`,
	},
	memberAccountDeletionRequested: {
		feed: `${v('hai', 'ha')} chiesto l’eliminazione dell’account e ${v('hai', 'ha')} lasciato la casa.{hasNewAdmin, select, yes { Ora {newAdminName} è admin.} other {}}`,
	},
	notificationSettingsUpdated: {
		feed: `${v('hai', 'ha')} cambiato le impostazioni delle notifiche.`,
	},
	notificationPushSubscribed: { feed: `${v('hai', 'ha')} attivato Web Push.` },
	notificationPushUnsubscribed: { feed: `${v('hai', 'ha')} disattivato Web Push.` },
	recurringCreated: {
		feed: `${v('hai', 'ha')} salvato {description} come modello di spesa fissa.`,
	},
	recurringPaused: { feed: `${v('hai', 'ha')} messo in pausa la spesa fissa {description}.` },
	recurringResumed: { feed: `${v('hai', 'ha')} riattivato la spesa fissa {description}.` },
	recurringUpdated: {
		feed: `${v('hai', 'ha')} modificato il modello di spesa fissa {description}.`,
	},
	recurringDeleted: {
		feed: `${v('hai', 'ha')} eliminato il modello di spesa fissa {description}.`,
	},
	recurringCharged: {
		feed: 'Spesa fissa registrata automaticamente: {description}.',
	},
	recurringAutoPaused: {
		feed: 'Il modello di spesa fissa {description} è stato messo in pausa automaticamente.',
	},
	recurringAdvanced: {
		feed: 'Creata da un modello di spesa fissa: {description}.',
	},
	shoppingCreated: { feed: `${v('hai', 'ha')} aggiunto {title} alla lista della spesa.` },
	shoppingUpdated: { feed: `${v('hai', 'ha')} modificato {name}.` },
	shoppingBought: { feed: `${v('hai', 'ha')} comprato {name}.` },
	shoppingReopened: { feed: `${v('hai', 'ha')} rimesso in lista {name}.` },
	shoppingDeleted: { feed: `${v('hai', 'ha')} rimosso {name} dalla lista della spesa.` },
	shoppingTripAnnounced: { feed: `${v('vai', 'va')} a fare la spesa.` },
	shoppingClearedBought: {
		feed: `${v('hai', 'ha')} rimosso {count, plural, one {# articolo comprato} other {# articoli comprati}}.`,
	},
	wgCreated: { feed: `${v('hai', 'ha')} creato la casa.` },
	wgUpdated: { feed: `${v('hai', 'ha')} cambiato le impostazioni della casa.` },
	wgInviteCreated: { feed: `${v('hai', 'ha')} creato un invito.` },
	wgInviteRevoked: { feed: `${v('hai', 'ha')} revocato un invito.` },
	timeline: {
		system: 'Sistema',
		shoppingBought: 'Comprato: {name}',
		shoppingAdded: 'Aggiunto: {name}',
		choreDone: 'Fatto: {title}',
		recurringFromTemplate: 'Aggiunto dalle spese fisse: {description}',
		recurringCreated: 'Aggiunto alle spese fisse: {description}',
		absenceAway:
			'{self, select, yes {sei} other {è}} fuori casa {length, select, day {in data {range}} other {nel periodo {range}}}.',
	},
	detail: {
		withImage: 'con immagine',
		splitCount: 'diviso tra {count, plural, one {# persona} other {# persone}}',
		everyDays: '{days, plural, =1 {ogni giorno} other {ogni # giorni}}',
		everyMonths: '{months, plural, =1 {ogni mese} other {ogni # mesi}}',
		nextDue: 'prossima scadenza {date}',
		renamed: '«{before}» ora si chiama «{after}»',
		currencyChanged: 'valuta {before} → {after}',
		timeZoneChanged: 'fuso orario {before} → {after}',
	},
} satisfies Catalog<typeof de>;
