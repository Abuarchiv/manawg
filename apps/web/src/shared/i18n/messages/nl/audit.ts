import type { Catalog } from '../catalog';
import type de from '../de/audit';

/** Dutch verbs change with the person: second person for the reader's own rows, third person otherwise. */
const v = (you: string, other: string) => `{self, select, yes {${you}} other {${other}}}`;
const have = v('hebt', 'heeft');

export default {
	summary: '{actorName} {text}',
	absenceCreated: { feed: `${have} een afwezigheid ingevoerd.` },
	absenceUpdated: { feed: `${have} een afwezigheid gewijzigd.` },
	absenceDeleted: { feed: `${have} een afwezigheid verwijderd.` },
	announcementCommentCreated: { feed: `${have} een antwoord geschreven.` },
	announcementCommentUpdated: { feed: `${have} een antwoord bewerkt.` },
	announcementCommentDeleted: {
		feed: `${have}{moderated, select, yes { als beheerder} other {}} een antwoord verwijderd.`,
	},
	announcementReactionAdded: { feed: `${have} met “{reaction}” gereageerd.` },
	announcementReactionRemoved: { feed: `${have} een reactie verwijderd.` },
	announcementCreated: { feed: `${have} een bericht op het prikbord geplaatst.` },
	announcementUpdated: {
		feed: `${have} {change, select, resolved {een bericht op het prikbord als opgelost gemarkeerd.} open {een bericht op het prikbord heropend.} other {een bericht op het prikbord bewerkt.}}`,
	},
	announcementDeleted: { feed: `${have} een bericht van het prikbord verwijderd.` },
	calendarFeedCreated: { feed: `${have} de agendafeed gemaakt.` },
	calendarFeedRotated: { feed: `${have} de agendafeed vernieuwd.` },
	calendarFeedRevoked: { feed: `${have} de agendafeed ingetrokken.` },
	chatMessageCreated: { feed: `${have} een bericht in de chat verzonden.` },
	chatMessageEdited: { feed: `${have} een chatbericht bewerkt.` },
	chatMessageDeleted: { feed: `${have} een chatbericht verwijderd.` },
	choreCreated: { feed: `${have} {title} aan het schoonmaakrooster toegevoegd.` },
	choreUpdated: { feed: `${have} {title} gewijzigd.` },
	choreDeleted: { feed: `${have} {title} uit het schoonmaakrooster verwijderd.` },
	choreCompleted: { feed: `${have} {title} gedaan.` },
	choreCompletionUndone: { feed: `${have} het afvinken van {title} ongedaan gemaakt.` },
	choreSkipped: { feed: `${have} deze beurt van {title} overgeslagen.` },
	eventCreated: { feed: `${have} de afspraak “{title}” toegevoegd.` },
	eventUpdated: {
		feed: `${have} {occurrence, select, cancel {een afspraak uit de reeks “{title}” verwijderd.} change {een afspraak uit de reeks “{title}” gewijzigd.} other {de afspraak “{title}” gewijzigd.}}`,
	},
	eventDeleted: { feed: `${have} de afspraak “{title}” verwijderd.` },
	expenseCreated: { feed: `${have} {description} ingevoerd.` },
	expenseUpdated: {
		feed: `${have} {description}{amountChange, select, yes { van {from} naar {to}} other {}} gewijzigd.`,
	},
	expenseDeleted: { feed: `${have} {description} verwijderd.` },
	expenseSplitSettled: { feed: `${have} een deel van {description} vereffend.` },
	expenseSplitReopened: { feed: `${have} een deel van {description} weer opengezet.` },
	expenseDebtSettled: {
		feed: `${have} {count, plural, one {# openstaand deel} other {# openstaande delen}} vereffend.`,
	},
	expenseDebtSettledManual: { feed: `${have} een betaling van {amount} ingevoerd.` },
	expenseDebtSettledManualVoided: {
		feed: '{self, select, yes {hebt} other {heeft}} een betaling van {amount} teruggedraaid.',
	},
	expenseReminderSent: {
		feed: `${have} {debtorName} herinnerd aan openstaande bedragen bij {creditorName}.`,
	},
	importCompleted: {
		feed: `${have} {inserted, plural, one {# uitgave} other {# uitgaven}} geïmporteerd.`,
	},
	importUndone: {
		feed: `${have} een import ongedaan gemaakt ({removed, plural, one {# uitgave} other {# uitgaven}}).`,
	},
	inventoryCreated: { feed: `${have} {name} aan de voorraad toegevoegd.` },
	inventoryUpdated: { feed: `${have} {name} in de voorraad gewijzigd.` },
	inventoryDeleted: {
		feed: `${have} {hasName, select, yes {{name}} other {een artikel}} uit de voorraad verwijderd.`,
	},
	inventoryConsumed: {
		feed: `${have} {quantity} {unitKey, select, piece {{count, plural, =1 {stuk} other {stuks}}} litre {L} kilogram {kg} roll {{count, plural, =1 {rol} other {rollen}}} pack {{count, plural, =1 {pak} other {pakken}}} other {{unit}}} {name} gebruikt.`,
	},
	memberInvited: { feed: `${have} een uitnodiging per e-mail verstuurd.` },
	memberJoined: { feed: `${v('bent', 'is')} via een uitnodiging lid van het huis geworden.` },
	memberReactivated: { feed: `${have} {name} weer geactiveerd.` },
	memberDeactivated: { feed: `${have} {name} als verhuisd gemarkeerd.` },
	memberRenamed: {
		feed: '{self, select, yes {{byOther, select, yes {hebt de naam {before} in {after} veranderd.} other {hebt je naam veranderd (eerder {before}).}}} other {{byOther, select, yes {heeft de naam {before} in {after} veranderd.} other {heeft de eigen naam veranderd (eerder {before}).}}}}',
	},
	memberAdminTransferred: { feed: `${have} de beheerdersrol aan {name} overgedragen.` },
	memberAccountDeletionRequested: {
		feed: `${have} het verwijderen van het account aangevraagd en ${have} het huis verlaten.{hasNewAdmin, select, yes { {newAdminName} is nu beheerder.} other {}}`,
	},
	notificationSettingsUpdated: { feed: `${have} de meldingsinstellingen gewijzigd.` },
	notificationPushSubscribed: { feed: `${have} Web Push aangezet.` },
	notificationPushUnsubscribed: { feed: `${have} Web Push uitgezet.` },
	recurringCreated: { feed: `${have} {description} als sjabloon voor vaste lasten opgeslagen.` },
	recurringPaused: { feed: `${have} de vaste last {description} gepauzeerd.` },
	recurringResumed: { feed: `${have} de vaste last {description} hervat.` },
	recurringUpdated: { feed: `${have} het sjabloon voor vaste lasten {description} gewijzigd.` },
	recurringDeleted: { feed: `${have} het sjabloon voor vaste lasten {description} verwijderd.` },
	recurringCharged: {
		feed: '{description} is automatisch uit de vaste lasten ingevoerd.',
	},
	recurringAutoPaused: {
		feed: 'Het sjabloon voor vaste lasten {description} is automatisch gepauzeerd.',
	},
	recurringAdvanced: {
		feed: '{description} is overgenomen uit een sjabloon voor vaste lasten.',
	},
	shoppingCreated: { feed: `${have} {title} op de boodschappenlijst gezet.` },
	shoppingUpdated: { feed: `${have} {name} gewijzigd.` },
	shoppingBought: { feed: `${have} {name} gekocht.` },
	shoppingReopened: { feed: `${have} {name} weer op de lijst gezet.` },
	shoppingDeleted: { feed: `${have} {name} van de boodschappenlijst verwijderd.` },
	shoppingTripAnnounced: { feed: `${v('gaat', 'gaat')} boodschappen doen.` },
	shoppingClearedBought: {
		feed: `${have} {count, plural, one {# gekocht artikel} other {# gekochte artikelen}} verwijderd.`,
	},
	wgCreated: { feed: `${have} het huis aangemaakt.` },
	wgUpdated: { feed: `${have} de huisinstellingen gewijzigd.` },
	wgInviteCreated: { feed: `${have} een uitnodiging gemaakt.` },
	wgInviteRevoked: { feed: `${have} een uitnodiging ingetrokken.` },
	timeline: {
		system: 'Systeem',
		shoppingBought: '{name} gekocht',
		shoppingAdded: '{name} toegevoegd',
		choreDone: '{title} gedaan',
		recurringFromTemplate: '{description} uit de vaste lasten ingevoerd',
		recurringCreated: '{description} bij de vaste lasten ingevoerd',
		absenceAway:
			'{self, select, yes {bent} other {is}} {length, select, day {op} other {van}} {range} weg.',
	},
	detail: {
		withImage: 'met afbeelding',
		splitCount: 'verdeeld over {count, plural, one {# persoon} other {# personen}}',
		everyDays: '{days, plural, =1 {dagelijks} other {om de # dagen}}',
		everyMonths: '{months, plural, =1 {maandelijks} other {om de # maanden}}',
		nextDue: 'volgende vervaldatum {date}',
		renamed: '“{before}” heet nu “{after}”',
		currencyChanged: 'valuta {before} → {after}',
		timeZoneChanged: 'tijdzone {before} → {after}',
	},
} satisfies Catalog<typeof de>;
