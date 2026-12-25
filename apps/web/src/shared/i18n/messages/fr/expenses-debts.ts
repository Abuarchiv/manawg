import type { Catalog } from '../catalog';
import type de from '../de/expenses-debts';

export default {
	page: {
		title: 'Rappels',
		loading: 'Chargement…',
		emptyTitle: 'Tout est réglé',
		emptyBody: 'Il n’y a rien à régler entre vous.',
		nobodyTitle: 'Personne ne te doit rien',
		nobodyBody: 'Dès que quelqu’un te devra de l’argent, tu pourras envoyer un rappel ici.',
		waitTitle: 'Personne à relancer pour le moment',
		waitBody: 'La liste ci-dessous indique la raison pour chaque personne.',
		openDebts: 'Paiements à régler',
		moreDebts: 'Autres paiements à régler',
		openDebtsLoading: 'Chargement des montants à régler',
		recent: 'Rappels récents',
		loadError: { reminders: 'Impossible de charger les rappels' },
		boundary: {
			title: 'Les rappels ne se chargent pas pour le moment',
		},
	},
	debtLine:
		'{debtorSelf, select, yes {Tu dois à {creditor}} other {{creditorSelf, select, yes {{debtor} te doit} other {{debtor} doit à {creditor}}}}}',
	age: { since: 'depuis le {day}', today: 'depuis aujourd’hui' },
	reason: {
		title: '«\u00a0{title}\u00a0»',
		direct: 'Pour {names}',
		mixed: 'Pour {names}, compensé avec d’autres dépenses',
		netted: 'Compensé à partir de toutes les dépenses à régler de la coloc',
		more: '{count, plural, one {# autre} other {# autres}}',
	},
	remind: {
		idle: 'Relancer',
		sending: 'Envoi…',
		sent: 'Envoyé',
		cooldown: 'De nouveau possible plus tard',
		optedOut: 'Ne souhaite pas de rappels',
		about:
			'Relancer {debtor} pour {amount}{creditorSelf, select, yes {} other {, à régler à {creditor}}}',
		preview: 'Ce que lit {debtor}',
		needsInternet: 'Il faut une connexion pour ça.',
		again: 'Rappel envoyé, de nouveau possible {when}',
		sentTo: 'Rappel envoyé à {name}.',
		sentPlain: 'Rappel envoyé.',
		deliveryFailed: 'Rappel enregistré. La notification push n’a pas pu être envoyée.',
		deliveryUnknown: 'Rappel enregistré. L’envoi de la notification n’a pas pu être confirmé.',
		keyUnavailable: 'Impossible d’envoyer le rappel de manière fiable. Réessaie.',
		errors: {
			subject: 'Impossible d’envoyer le rappel',
			cooldown: 'Patiente un peu ({hours}\u00a0h par personne).',
			rateLimited: 'Trop de rappels. Réessaie plus tard.',
			optedOut: 'Cette personne ne reçoit pas de rappels.',
			noOpenDebt: 'Il n’y a aucun montant à régler entre vous.',
			notAMember: 'Rejoins de nouveau la coloc.',
		},
	},
	history: {
		line: '{debtorSelf, select, yes {Toi} other {{debtor}}}{creditorSelf, select, yes {} other {, pour {creditor}}}',
	},
	stage: {
		youOwe: 'Tu dois à {names}',
		owesYou: '{names} te {count, plural, one {doit} other {doivent}}',
		youOweTotal: 'Tu dois au total',
		owedToYouTotal: 'On te doit au total',
		settled: 'Tout est réglé',
		settledDetail: 'Il n’y a rien à régler entre toi et les autres.',
	},
	open: {
		title: 'Paiements à régler',
		to: 'À {name}',
		from: 'De\u00a0: {name}',
	},
	balances: {
		title: 'Soldes de la coloc',
		listLabel: 'Solde par membre',
		you: 'Toi',
		gets: '{self, select, yes {reçois} other {reçoit}} {amount}',
		owes: '{self, select, yes {dois} other {doit}} {amount}',
		settled: 'réglé',
		others: 'Autres paiements de la coloc',
		statement: 'Bilan',
	},
	settle: {
		button: 'Régler',
		buttonAria: 'Régler\u00a0: {debtor} à {creditor}, {amount}',
		checking: 'Vérification…',
		checkFailed: 'Impossible de vérifier le paiement. Réessaie dans un instant.',
		noDirectSplits:
			'Ce montant ne correspond à aucune dépense précise. Enregistre-le comme paiement en espèces.',
		recorded:
			'Paiement enregistré\u00a0: {amount} {fromSelf, select, yes {à {to}} other {par {from}}}.',
		recordedWithRemaining:
			'Paiement enregistré\u00a0: {amount} {fromSelf, select, yes {à {to}} other {par {from}}}. Il reste {remaining} à régler.',
		nothingOpen: 'Il n’y a plus rien à régler entre vous.',
		nothingRecorded:
			'Aucun paiement enregistré. Les dépenses à régler sont en cours de rechargement.',
		cashRecorded:
			'Paiement en espèces enregistré\u00a0: {amount} {fromSelf, select, yes {à {to}} other {par {from}}}.',
	},
	review: {
		title: 'Enregistrer un paiement',
		// Read as one sentence, each half next to the face it names.
		payer: '{fromSelf, select, yes {Toi} other {{from}}} à',
		payee: '{toSelf, select, yes {toi} other {{to}}}',
		// Who the debt is with, seen by the reader; the three lines below end with it.
		where:
			'{fromSelf, select, yes {avec {to}} other {{toSelf, select, yes {avec {from}} other {entre {from} et {to}}}}}',
		open: 'À régler {where}',
		rest: '{paid, select, yes {Maintenant,} other {Ensuite,}} il reste {rest} à régler {where}',
		restNone:
			'{paid, select, yes {Maintenant,} other {Ensuite,}} il n’y a plus rien à régler {where}',
		recorded: 'Enregistré',
		howMuch:
			'{fromSelf, select, yes {Combien as-tu payé\u00a0?} other {Montant payé par {from}\u00a0?}}',
		part: 'Une partie',
		partDetail: 'Dépenses précises',
		all: 'Tout',
		allDetail: 'En espèces',
		shares: '{count, plural, one {# dépense} other {# dépenses}}',
		sharesOfPart: '{count, plural, one {# dépense} other {# dépenses}} dans le montant partiel',
		sharesToggle:
			'{open, select, yes {Masquer} other {Voir}} {count, plural, one {# dépense} other {# dépenses}}',
		show: 'Voir',
		hide: 'Masquer',
		sharesLabel: 'Dépenses incluses',
		expense: 'Dépense',
		offset: 'Déduit',
		currentShare: 'Encore à régler',
		noShares: 'Ce montant ne correspond à aucune dépense précise.',
		note: 'N’enregistre que ce qui est déjà payé.\nManaWG ne transfère pas d’argent.',
		recordPaid: 'Marquer {amount} comme payé',
		recordCash: 'Noter {amount} en espèces',
	},
	cash: {
		listTitle: 'Paiements en espèces',
		title: 'Paiement en espèces',
		paidAt: 'Payé',
		line: '{fromSelf, select, yes {Toi} other {{from}}} à {toSelf, select, yes {toi} other {{to}}}',
		void: 'Annuler le paiement',
		voidAria: 'Annuler le paiement\u00a0: {amount}, payeur\u00a0: {from}, bénéficiaire\u00a0: {to}',
		voidTitle: 'Annuler le paiement en espèces\u00a0?',
		voidBody:
			'Le paiement en espèces de {amount} (payeur\u00a0: {from}, bénéficiaire\u00a0: {to}) sera annulé et le montant sera de nouveau à régler. Si seul le montant est faux, saisis de nouveau le paiement ensuite.',
		voidKeyUnavailable: 'Impossible d’enregistrer l’annulation de manière fiable. Réessaie.',
		voided:
			'Paiement en espèces annulé\u00a0: {amount}, payeur\u00a0: {from}, bénéficiaire\u00a0: {to}.',
	},
	errors: {
		sentence: '{subject}.',
		settleSubject: 'Impossible d’enregistrer le paiement',
		voidSubject: 'Impossible d’annuler le paiement en espèces',
		settlementChanged:
			'Les montants à régler ont changé. Vérifie de nouveau le paiement avant de l’enregistrer.',
		reviewRequired: 'Vérifie d’abord les dépenses concernées et le montant.',
		memberNotInWg: 'Au moins un membre ne fait plus partie de cette coloc.',
		notPartyToDebt: 'Ce montant ne te concerne pas.',
		notPartyToPayment: 'Ce paiement ne te concerne pas.',
		invalidRequest: 'La demande n’était pas valide.',
		amountInvalid: 'Le montant n’est pas valide.',
		paymentNotFound: 'Ce paiement en espèces n’existe plus.',
		paymentVoided: 'Ce paiement en espèces a déjà été annulé.',
	},
} satisfies Catalog<typeof de>;
