import type { Catalog } from '../catalog';
import type de from '../de/audit';

/** French verbs change with the person: second person for the reader's own rows, third person otherwise. */
const v = (you: string, other: string) => `{self, select, yes {${you}} other {${other}}}`;

export default {
	summary: '{actorName} {text}',
	absenceCreated: { feed: `${v('as ajouté', 'a ajouté')} une absence.` },
	absenceUpdated: { feed: `${v('as modifié', 'a modifié')} une absence.` },
	absenceDeleted: { feed: `${v('as retiré', 'a retiré')} une absence.` },
	announcementCommentCreated: { feed: `${v('as écrit', 'a écrit')} une réponse.` },
	announcementCommentUpdated: { feed: `${v('as modifié', 'a modifié')} une réponse.` },
	announcementCommentDeleted: {
		feed: `${v('as supprimé', 'a supprimé')} une réponse{moderated, select, yes { en tant qu’admin} other {}}.`,
	},
	announcementReactionAdded: { feed: `${v('as réagi', 'a réagi')} avec «\u00a0{reaction}\u00a0».` },
	announcementReactionRemoved: { feed: `${v('as retiré', 'a retiré')} une réaction.` },
	announcementCreated: { feed: `${v('as créé', 'a créé')} une annonce.` },
	announcementUpdated: {
		feed: `{change, select, resolved {${v('as marqué', 'a marqué')} une annonce comme résolue.} open {${v('as rouvert', 'a rouvert')} une annonce.} other {${v('as modifié', 'a modifié')} une annonce.}}`,
	},
	announcementDeleted: { feed: `${v('as supprimé', 'a supprimé')} une annonce.` },
	calendarFeedCreated: { feed: `${v('as créé', 'a créé')} le flux du calendrier.` },
	calendarFeedRotated: { feed: `${v('as renouvelé', 'a renouvelé')} le flux du calendrier.` },
	calendarFeedRevoked: { feed: `${v('as révoqué', 'a révoqué')} le flux du calendrier.` },
	chatMessageCreated: { feed: `${v('as envoyé', 'a envoyé')} un message dans le chat.` },
	chatMessageEdited: { feed: `${v('as modifié', 'a modifié')} un message du chat.` },
	chatMessageDeleted: { feed: `${v('as supprimé', 'a supprimé')} un message du chat.` },
	choreCreated: { feed: `${v('as ajouté', 'a ajouté')} {title} au planning ménage.` },
	choreUpdated: { feed: `${v('as modifié', 'a modifié')} {title}.` },
	choreDeleted: { feed: `${v('as retiré', 'a retiré')} {title} du planning ménage.` },
	choreCompleted: { feed: `${v('as terminé', 'a terminé')} {title}.` },
	choreCompletionUndone: { feed: `${v('as décoché', 'a décoché')} {title}.` },
	choreSkipped: { feed: `${v('as passé', 'a passé')} ce tour pour {title}.` },
	eventCreated: { feed: `${v('as ajouté', 'a ajouté')} l’événement «\u00a0{title}\u00a0».` },
	eventUpdated: {
		feed: `{occurrence, select, cancel {${v('as supprimé', 'a supprimé')} une date de la série «\u00a0{title}\u00a0».} change {${v('as modifié', 'a modifié')} une date de la série «\u00a0{title}\u00a0».} other {${v('as modifié', 'a modifié')} l’événement «\u00a0{title}\u00a0».}}`,
	},
	eventDeleted: { feed: `${v('as supprimé', 'a supprimé')} l’événement «\u00a0{title}\u00a0».` },
	expenseCreated: { feed: `${v('as ajouté', 'a ajouté')} {description}.` },
	expenseUpdated: {
		feed: `${v('as modifié', 'a modifié')} {description}{amountChange, select, yes { de {from} à {to}} other {}}.`,
	},
	expenseDeleted: { feed: `${v('as supprimé', 'a supprimé')} {description}.` },
	expenseSplitSettled: { feed: `${v('as réglé', 'a réglé')} une part pour {description}.` },
	expenseSplitReopened: { feed: `${v('as rouvert', 'a rouvert')} une part pour {description}.` },
	expenseDebtSettled: {
		feed: `${v('as réglé', 'a réglé')} {count, plural, one {# part à régler} other {# parts à régler}}.`,
	},
	expenseDebtSettledManual: {
		feed: '{self, select, yes {as enregistré} other {a enregistré}} un paiement de {amount}.',
	},
	expenseDebtSettledManualVoided: {
		feed: '{self, select, yes {as annulé} other {a annulé}} un paiement de {amount}.',
	},
	expenseReminderSent: {
		feed: `${v('as rappelé', 'a rappelé')} à {debtorName} les montants à régler à {creditorName}.`,
	},
	importCompleted: {
		feed: `${v('as importé', 'a importé')} {inserted, plural, one {# dépense} other {# dépenses}}.`,
	},
	importUndone: {
		feed: `${v('as annulé', 'a annulé')} un import ({removed, plural, one {# dépense} other {# dépenses}}).`,
	},
	inventoryCreated: { feed: `${v('as ajouté', 'a ajouté')} {name} aux réserves.` },
	inventoryUpdated: { feed: `${v('as modifié', 'a modifié')} {name} dans les réserves.` },
	inventoryDeleted: {
		feed: `${v('as retiré', 'a retiré')} {hasName, select, yes {{name}} other {un article}} des réserves.`,
	},
	inventoryConsumed: {
		feed: `${v('as pris', 'a pris')} {quantity} {unitKey, select, piece {{count, plural, =1 {pièce} other {pièces}}} litre {L} kilogram {kg} roll {{count, plural, =1 {rouleau} other {rouleaux}}} pack {{count, plural, =1 {paquet} other {paquets}}} other {{unit}}} ({name}).`,
	},
	memberInvited: { feed: `${v('as envoyé', 'a envoyé')} une invitation par e-mail.` },
	memberJoined: { feed: `${v('as rejoint', 'a rejoint')} la coloc sur invitation.` },
	memberReactivated: { feed: `${v('as réactivé', 'a réactivé')} {name}.` },
	memberDeactivated: { feed: `${v('as indiqué', 'a indiqué')} que {name} a quitté la coloc.` },
	memberRenamed: {
		feed: '{self, select, yes {{byOther, select, yes {as renommé {before} en {after}.} other {as changé ton nom (avant\u00a0: {before}).}}} other {{byOther, select, yes {a renommé {before} en {after}.} other {a changé son nom (avant\u00a0: {before}).}}}}',
	},
	memberAdminTransferred: { feed: `${v('as transmis', 'a transmis')} le rôle d’admin à {name}.` },
	memberAccountDeletionRequested: {
		feed: `${v('as demandé', 'a demandé')} la suppression du compte et ${v('as quitté', 'a quitté')} la coloc.{hasNewAdmin, select, yes { {newAdminName} est désormais admin.} other {}}`,
	},
	notificationSettingsUpdated: {
		feed: `${v('as modifié', 'a modifié')} les réglages des notifications.`,
	},
	notificationPushSubscribed: { feed: `${v('as activé', 'a activé')} Web Push.` },
	notificationPushUnsubscribed: { feed: `${v('as désactivé', 'a désactivé')} Web Push.` },
	recurringCreated: {
		feed: `${v('as enregistré', 'a enregistré')} {description} comme modèle de frais fixes.`,
	},
	recurringPaused: { feed: `${v('as mis', 'a mis')} en pause les frais fixes {description}.` },
	recurringResumed: { feed: `${v('as repris', 'a repris')} les frais fixes {description}.` },
	recurringUpdated: {
		feed: `${v('as modifié', 'a modifié')} le modèle de frais fixes {description}.`,
	},
	recurringDeleted: {
		feed: `${v('as supprimé', 'a supprimé')} le modèle de frais fixes {description}.`,
	},
	recurringCharged: { feed: '{description} a été ajouté automatiquement depuis les frais fixes.' },
	recurringAutoPaused: {
		feed: 'Le modèle de frais fixes {description} a été mis en pause automatiquement.',
	},
	recurringAdvanced: { feed: '{description} a été créé à partir d’un modèle de frais fixes.' },
	shoppingCreated: { feed: `${v('as ajouté', 'a ajouté')} {title} à la liste de courses.` },
	shoppingUpdated: { feed: `${v('as modifié', 'a modifié')} {name}.` },
	shoppingBought: { feed: `${v('as acheté', 'a acheté')} {name}.` },
	shoppingReopened: { feed: `${v('as rouvert', 'a rouvert')} {name}.` },
	shoppingDeleted: { feed: `${v('as retiré', 'a retiré')} {name} de la liste de courses.` },
	shoppingTripAnnounced: { feed: `${v('vas', 'va')} faire les courses.` },
	shoppingClearedBought: {
		feed: `${v('as retiré', 'a retiré')} {count, plural, one {# article acheté} other {# articles achetés}}.`,
	},
	wgCreated: { feed: `${v('as créé', 'a créé')} la coloc.` },
	wgUpdated: { feed: `${v('as modifié', 'a modifié')} les réglages de la coloc.` },
	wgInviteCreated: { feed: `${v('as créé', 'a créé')} une invitation.` },
	wgInviteRevoked: { feed: `${v('as révoqué', 'a révoqué')} une invitation.` },
	timeline: {
		system: 'Système',
		shoppingBought: 'Acheté\u00a0: {name}',
		shoppingAdded: 'Ajouté\u00a0: {name}',
		choreDone: 'Terminé\u00a0: {title}',
		recurringFromTemplate: 'Ajouté depuis les frais fixes\u00a0: {description}',
		recurringCreated: 'Ajouté aux frais fixes\u00a0: {description}',
		absenceAway:
			'{self, select, yes {n’es pas là} other {n’est pas là}} {length, select, day {le {range}} other {({range})}}.',
	},
	detail: {
		withImage: 'avec image',
		splitCount: 'partagé entre {count, plural, one {# personne} other {# personnes}}',
		everyDays: '{days, plural, =1 {chaque jour} other {tous les # jours}}',
		everyMonths: '{months, plural, =1 {chaque mois} other {tous les # mois}}',
		nextDue: 'prochaine échéance\u00a0: {date}',
		renamed: '«\u00a0{before}\u00a0» s’appelle maintenant «\u00a0{after}\u00a0»',
		currencyChanged: 'devise {before} → {after}',
		timeZoneChanged: 'fuseau horaire {before} → {after}',
	},
} satisfies Catalog<typeof de>;
