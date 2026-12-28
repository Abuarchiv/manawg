import type { Catalog } from '../catalog';
import type de from '../de/push';

export default {
	fallback: {
		wgName: 'ta coloc',
		someone: 'Quelqu’un',
		expense: 'une dépense',
		fixedCostTemplate: 'Un modèle de frais fixes',
		creditor: 'quelqu’un',
		task: 'Une tâche',
		shoppingItem: 'quelque chose',
		event: 'Événement',
		supply: 'Réserve',
		post: 'Annonce',
		newMessage: 'Nouveau message',
		newReply: 'Nouvelle réponse',
		newMention: 'Nouvelle mention',
		soon: 'bientôt',
	},
	eventTime: {
		allDay: '{date} (toute la journée)',
	},
	test: {
		title: 'Test ManaWG',
		body: 'Les notifications fonctionnent pour {wgName}.',
	},
	choreReminder: {
		title: 'Rappel',
		sinceDay: '{actorName} te relance\u00a0: {title} est à faire depuis {day}.',
		sinceDate: '{actorName} te relance\u00a0: {title} est à faire depuis le {date}.',
	},
	expenseCreated: {
		title: 'Nouvelle dépense',
		body: '{actorName} a ajouté {title} pour {amount} dans {wgName}.',
	},
	expenseUpdated: {
		title: 'Dépense modifiée',
		share: '{actorName} a modifié {title}\u00a0: ta part {from} → {to}',
		same: '{actorName} a modifié {title}. Ta part reste à {amount}.',
	},
	expenseDeleted: {
		title: 'Dépense supprimée',
		debtor: '{actorName} a supprimé {title}. Tu dois {amount} de moins.',
		payer: '{actorName} a supprimé {title}. On te doit {amount} de moins.',
	},
	recurringCharged: {
		title: 'Frais fixes ajoutés',
		body: 'Frais fixes ajoutés\u00a0: {description} {amount}',
	},
	expenseReminder: {
		title: 'Rappel',
		body: '{amount} à {creditor}, encore à régler.',
		bodyAged:
			'{amount} à {creditor}, à régler depuis {days, plural, one {{days, number,\u00a0::group-off} jour} other {{days, number,\u00a0::group-off} jours}}.',
	},
	debtSettled: {
		title: 'Règlement enregistré',
		received: '{actorName} a confirmé avoir reçu {amount} de ta part.',
		paid: '{actorName} t’a versé {amount}. Si ce n’est pas exact, ouvre la dépense et remets la part à régler.',
		paidCash:
			'{actorName} t’a versé {amount}. Si ce n’est pas exact, annule le paiement sous Argent > Paiements en espèces.',
	},
	paymentVoided: {
		title: 'Paiement en espèces annulé',
		body: '{actorName} a annulé le paiement en espèces de {amount}. Le montant est de nouveau à régler.',
	},
	importCompleted: {
		title: 'Import terminé',
		body: '{actorName} a importé {inserted, plural, one {{inserted, number,\u00a0::group-off} dépense} other {{inserted, number,\u00a0::group-off} dépenses}} dans {wgName}.',
	},
	announcementPosted: {
		title: 'Nouvelle annonce',
		body: '{actorName} dans {wgName}\u00a0: {title}',
	},
	announcementCommented: {
		title: 'Nouvelle réponse',
		body: '{actorName} a répondu à une annonce\u00a0: {title}',
	},
	announcementResolved: {
		title: 'Annonce résolue',
		body: '{actorName} a marqué une annonce comme résolue\u00a0: {title}',
	},
	memberJoined: {
		title: 'Nouvelle arrivée dans la coloc',
		body: '{actorName} a rejoint {wgName}.',
	},
	choreDue: {
		title: 'Planning ménage',
		today: '{title} est à faire aujourd’hui dans {wgName}.',
		tomorrow: '{title} est à faire demain dans {wgName}.',
		onDate: '{title} est à faire le {date} dans {wgName}.',
		overdue:
			'{title} attend dans {wgName} depuis {days, plural, one {{days, number,\u00a0::group-off} jour} other {{days, number,\u00a0::group-off} jours}}.',
		unassigned: 'Personne n’est responsable.',
		many: 'À faire pour toi\u00a0: {titles}',
		manyOpen: 'À faire dans {wgName}\u00a0: {titles}.',
	},
	shoppingAdded: {
		title: 'Liste de courses',
		body: '{actorName} a ajouté {title} à la liste de courses de {wgName}.',
		bodyMany:
			'{actorName} a ajouté {count, plural, one {{count, number,\u00a0::group-off} article} other {{count, number,\u00a0::group-off} articles}} à la liste de courses.',
	},
	shoppingTrip: {
		title: 'Liste de courses',
		body: '{actorName} va faire les courses. {count, plural, one {{count, number} article est} other {{count, number,\u00a0::group-off} articles sont}} sur la liste. Il manque quelque chose\u00a0?',
	},
	eventCreated: {
		title: 'Nouvel événement',
		body: '{actorName} a ajouté «\u00a0{title}\u00a0» dans {wgName} pour le {when}.',
	},
	eventMoved: {
		title: 'Événement déplacé',
		series: '{actorName} a déplacé l’événement récurrent «\u00a0{title}\u00a0» dans {wgName}.',
		single: '{actorName} a déplacé «\u00a0{title}\u00a0» dans {wgName} au {when}.',
	},
	eventCancelled: {
		title: 'Événement annulé',
		series: '{actorName} a annulé l’événement récurrent «\u00a0{title}\u00a0» dans {wgName}.',
		single: '{actorName} a annulé «\u00a0{title}\u00a0» du {when} dans {wgName}.',
	},
	eventUpcoming: {
		title: 'Événement demain',
		allDay: 'Demain dans {wgName}\u00a0: «\u00a0{title}\u00a0» le {when}.',
		timed: 'Demain dans {wgName}\u00a0: «\u00a0{title}\u00a0», {when}.',
	},
	eventToday: {
		title: 'Événement aujourd’hui',
		allDay: 'Aujourd’hui dans {wgName}\u00a0: «\u00a0{title}\u00a0» dure toute la journée.',
		ongoing: 'Aujourd’hui dans {wgName}\u00a0: «\u00a0{title}\u00a0» est toujours en cours.',
		timed: 'Aujourd’hui dans {wgName}\u00a0: «\u00a0{title}\u00a0», {when}.',
	},
	lowStock: {
		title: 'Réserve bientôt à court',
		body: 'Bientôt à court dans {wgName}\u00a0: {itemName}.',
		bodyDetail: 'Bientôt à court dans {wgName}\u00a0: {itemName} ({quantity} sur {threshold}).',
	},
	chatMessage: {
		title: 'Chat de {wgName}',
		body: '{sender}\u00a0: {preview}',
	},
	chatMention: {
		title: 'Mention de {sender}',
		body: '{sender} a parlé de toi\u00a0: {preview}',
	},
} satisfies Catalog<typeof de>;
