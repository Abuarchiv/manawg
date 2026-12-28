import type { Catalog } from '../catalog';
import type de from '../de/expenses-form';

export default {
	title: {
		editTemplate: 'Modifier les frais fixes',
		editQueuedTemplate: 'Modifier les frais fixes en attente',
		editQueuedExpense: 'Modifier la dépense en attente',
		edit: 'Modifier la dépense',
		add: 'Nouvelle dépense',
	},
	submit: {
		saveTemplate: 'Enregistrer',
		saveTemplateAria: 'Enregistrer les frais fixes',
		saveAsExpense: 'Enregistrer en dépense',
		save: 'Enregistrer',
		saveAria: 'Enregistrer la dépense',
	},
	fields: {
		description: 'Description',
		descriptionPlaceholder: 'p. ex. Courses',
		amount: 'Montant',
		category: 'Catégorie',
		date: 'Date',
		paidBy: 'Payé par',
		yourShare: 'Ta part',
		dateMissing: 'Choisis une date',
		you: 'Toi',
		payerYou: '{name} (toi)',
		payerLocked: 'Ne peut pas être modifié par la suite.',
	},
	actions: {
		loadServer: 'Charger la version du serveur',
		keepDraft: 'Garder mon brouillon',
	},
	draft: {
		replaceTitle: 'Abandonner le brouillon\u00a0?',
		replaceBody:
			'Tes saisies non enregistrées seront remplacées par «\u00a0{description}\u00a0». Les dépenses déjà enregistrées sont conservées.',
		replaceKeep: 'Garder le brouillon',
		replaceDiscard: 'Abandonner le brouillon',
		closeTitle: 'Garder ta saisie\u00a0?',
		closeBody: 'Tu pourras continuer plus tard.',
		closeContinue: 'Revenir à la dépense',
		closeDiscard: 'Abandonner',
		closeKeep: 'Garder pour plus tard',
		existingKept: 'Ton brouillon existant est conservé.',
		replaceWith: 'Abandonner le brouillon et utiliser «\u00a0{description}\u00a0»',
		kept: 'Brouillon, pas encore enregistré',
		clear: 'Vider',
		notSynced:
			'Pas encore synchronisé. La modification sera envoyée dès que tu auras une connexion.',
	},
	split: {
		alone:
			'Il n’y a encore que toi. La dépense ne compte que pour toi, tu pourras la modifier plus tard.',
		toggleAria: 'Répartition',
		equal: 'À parts égales',
		equalAria: 'Répartition\u00a0: à parts égales',
		manual: 'Manuelle',
		manualAria: 'Répartition\u00a0: manuelle',
		shares: 'Parts',
		sharesAria: 'Répartition\u00a0: par parts',
		weightAria: '{self, select, yes {Toi, ton poids} other {Poids\u00a0: {name}}}, de 1 à 9',
		weightHint: 'Donne à chaque personne un poids de 1 à 9. Laisse vide si elle n’a aucune part.',
		lockedHint:
			'Les parts des personnes parties restent inchangées. Les autres se partagent le reste.',
		movedOut: '(a quitté la coloc)',
		shareAria:
			'{self, select, yes {Toi, ta part} other {Part\u00a0: {name}}} en {currency, select, EUR {euros} other {{currency}}}',
		shareAriaMovedOut:
			'Part\u00a0: {name}, en {currency, select, EUR {euros} other {{currency}}}, a quitté la coloc. La part reste inchangée.',
		zeroHint: 'Laisse vide ou saisis {zero} pour aucune part.',
		settledShareLocked:
			'{name}\u00a0: la part de {previous} est déjà payée{removed, select, yes {} other {, elle passerait à {next}}}. Retire d’abord la coche à côté de {name} dans la dépense.',
		participantsAria: 'Personnes concernées',
		distribute: 'Répartir le reste',
	},
	extras: {
		addReceipt: 'Ajouter',
		attached: 'Joint',
		receipt: 'Justificatif',
		repeat: 'Répéter',
		never: 'Jamais',
		repeatHint: 'S’ajoute de nouveau tout seul le {date} et figure ensuite dans les frais fixes.',
		readReceipt: 'Lire le montant du justificatif',
		readingReceipt: 'Lecture du justificatif…',
		receiptFound: 'Reconnu\u00a0: {details}',
		receiptApply: 'Appliquer',
		receiptNothing: 'Aucun montant trouvé sur le justificatif.',
		receiptMatches: 'Le montant est déjà le bon.',
	},
	duplicate: {
		hint: 'Déjà saisie\u00a0? {day}, payée par {name}\u00a0: «\u00a0{title}\u00a0»',
	},
	blocked: {
		settledShare: '{name}\u00a0: la part est déjà payée.',
		amount: 'Le montant n’est pas encore correct.',
		open: 'Il reste {amount}',
		tooMuch: '{amount} en trop',
		ownShare:
			'Sans part à ton nom, seule la personne qui a payé ({payer}) peut saisir cette dépense.',
		uploading: 'Le justificatif est encore en cours d’envoi.',
	},
	intervals: {
		monthly: 'mensuel',
		quarterly: 'trimestriel',
		halfYearly: 'semestriel',
		yearly: 'annuel',
		everyMonths: 'tous les {count} mois',
	},
	validation: {
		description: 'Saisis une courte description.',
		date: 'Choisis une date qui n’est pas dans le futur.',
		amountDecimals:
			'{digits, plural, =0 {Saisis le montant sans décimales.} one {# décimale au maximum.} other {# décimales au maximum.}}',
		amountTooLarge: 'Le montant ne peut pas dépasser {max}.',
		amountInvalid: 'Saisis un montant supérieur à {zero}, p. ex. {example}.',
	},
	notices: {
		receiptUploadFailed: 'Impossible d’envoyer le justificatif. Réessaie ou retire-le.',
		draftBroken:
			'Ce brouillon ne peut plus être associé à sa dépense. Rouvre la dépense d’origine ou abandonne le brouillon.',
		draftBrokenKept:
			'Ce brouillon ne peut plus être associé à sa dépense. Tes saisies sont conservées\u00a0; rouvre la dépense d’origine ou abandonne le brouillon.',
		reloadFailed: 'Impossible de recharger la liste. Réessaie dans un instant.',
		conflict:
			'Cette dépense a été modifiée entre-temps. Recharge la liste, puis choisis la bonne version.',
		templateUnavailable:
			'Ces frais fixes ne sont pas disponibles pour le moment. Actualise la page et réessaie.',
		saved: 'Dépense enregistrée.',
		updated: 'Dépense mise à jour.',
		savedLent:
			'{count, plural, one {Enregistré. Tu as avancé {amount} pour {name}.} other {Enregistré. Tu as avancé {amount} pour {count} personnes.}}',
		savedOwe: 'Enregistré. Ta part\u00a0: {amount}.',
		savedOwn: 'Enregistré. Rien que pour toi, rien à répartir.',
		noMoneyMoved: 'Les paiements se font en dehors de l’appli.',
		repeatSaved: 'Elle figure maintenant aussi dans les frais fixes.',
		repeatFailed:
			'La dépense est enregistrée, mais pas dans les frais fixes. Ajoute-la de nouveau là-bas.',
		keyUnavailableExpense: 'Impossible d’envoyer la dépense de manière fiable. Réessaie.',
		keyUnavailableRecurring:
			'Impossible d’envoyer la dépense des frais fixes de manière fiable. Réessaie.',
		keyUnavailableTemplate: 'Impossible d’enregistrer les frais fixes de manière fiable. Réessaie.',
		recurringQueued:
			'Dépense mise en attente hors ligne. Les frais fixes ne changeront qu’au retour de la connexion.',
		recurringQueueBlocked:
			'Le stockage hors ligne est bloqué. La dépense des frais fixes n’a pas pu être mise en attente et a été annulée.',
		recurringBooked: 'Dépense des frais fixes enregistrée.',
		templateSavedOffline: 'Les frais fixes attendent une connexion.',
		templateGoneRemoved: 'Ces frais fixes n’existent plus.',
		templateUpdated: 'Frais fixes mis à jour.',
		templateSaved: 'Frais fixes enregistrés.',
		queueBlockedDraft:
			'Le stockage hors ligne est bloqué. Laisse le brouillon ouvert et réessaie plus tard.',
		offlineDraftCleanupFailed:
			'Enregistré hors ligne, mais l’ancien brouillon n’a pas pu être supprimé. Vérifie la file d’attente hors ligne.',
		draftCleanupFailed: 'Enregistré, mais l’ancien brouillon hors ligne n’a pas pu être supprimé.',
		queueEditAlreadySent: 'La saisie a déjà été envoyée. Vérifie la liste.',
	},
	errors: {
		withPeriod: '{subject}.',
		invalidRequest: 'La demande n’était pas valide.',
		splitSumMismatch:
			'Les montants ne correspondent pas. La somme des parts doit être égale au total.',
		paidByMustIncludeCaller:
			'Si tu ajoutes une dépense pour quelqu’un d’autre, ta propre part doit être supérieure à zéro.',
		notTemplateOwner:
			'Seuls la personne qui a créé ces frais fixes ou un admin de la coloc peuvent les modifier ou les supprimer.',
		recurringNotFound: 'Ces frais fixes n’existent plus. Recharge les dépenses.',
		editedExpenseDeleted:
			'La dépense d’origine a été supprimée. Tes modifications non enregistrées restent dans le brouillon\u00a0; tu peux les copier ou abandonner le brouillon.',
		save: {
			subject: 'Impossible d’enregistrer la dépense',
			amountInvalid: 'Le montant n’est pas valide.',
			descriptionInvalid: 'La description doit contenir entre 1 et {max} caractères.',
			currencyInvalid: 'La devise n’est pas valide.',
			imageInvalid: 'La pièce jointe n’est pas valide.',
			imageRemoved: 'La pièce jointe a été retirée. Envoie-la de nouveau.',
			expectedUpdatedAtInvalid: 'Recharge la liste et réessaie.',
			occurredAtInvalid: 'Vérifie la date de la dépense.',
			splitsDuplicateDebtor:
				'La répartition contient deux fois la même personne. Chaque personne ne peut apparaître qu’une fois.',
			notPayer: 'Seule la personne qui a payé peut modifier cette dépense.',
			hasSettledShares:
				'Une part est déjà payée, le montant et la répartition restent donc inchangés\u00a0; tu peux encore modifier la description, la date et la catégorie.',
			recurringPaused: 'Ces frais fixes sont en pause. Réactive-les dans les frais fixes.',
			recurringAdvanced:
				'Ces frais fixes ont déjà été enregistrés pour cette échéance. Recharge les dépenses et vérifie la liste.',
			recurringChanged:
				'Ces frais fixes ont été modifiés entre-temps. La liste a été rechargée\u00a0: vérifie le montant et la répartition, puis enregistre de nouveau.',
			memberNotInWg: 'Au moins un membre ne fait plus partie de cette coloc.',
			insertFailed: 'Vérifie la liste des dépenses et réessaie.',
			splitInsertFailed:
				'La dépense n’a pas pu être enregistrée entièrement\u00a0: recharge les dépenses et vérifie la répartition.',
			fetchFailed:
				'La dépense a peut-être été enregistrée\u00a0: recharge les dépenses et vérifie l’entrée.',
		},
		template: {
			subject: 'Impossible d’enregistrer les frais fixes',
			memberNotInWg:
				'Au moins un membre concerné par ces frais fixes ne fait plus partie de cette coloc.',
			insertFailed: 'Vérifie la liste et réessaie.',
			updateFailed:
				'Impossible de mettre à jour les frais fixes\u00a0: recharge les dépenses et vérifie-les.',
			amountInvalid: 'Vérifie le montant.',
			descriptionInvalid: 'Saisis une description.',
			intervalInvalid: 'Choisis un intervalle valide.',
			dueDateInvalid: 'Vérifie la prochaine échéance.',
			changed:
				'Ces frais fixes viennent d’être utilisés ou modifiés. Recharge les dépenses et modifie-les de nouveau.',
		},
		templateDelete: {
			subject: 'Impossible de supprimer les frais fixes',
			idInvalid: 'Impossible d’identifier ces frais fixes.',
			deleteFailed: 'Recharge les dépenses et vérifie qu’ils existent encore.',
		},
		advance: {
			alreadyAdvanced:
				'La dépense a été enregistrée, mais les frais fixes étaient déjà passés à l’échéance suivante. Vérifie qu’elle n’a pas été enregistrée deux fois.',
			updateFailed:
				'La dépense a été enregistrée, mais les frais fixes n’ont pas pu passer à l’échéance suivante. Recharge les dépenses et vérifie la prochaine échéance.',
			generic:
				'La dépense a été enregistrée, mais les frais fixes n’ont pas pu passer à l’échéance suivante. Vérifie-les plus tard.',
		},
		split: {
			invalidShare:
				'Au moins une part n’est pas valide. Saisis un montant valide ou laisse le champ vide.',
			invalidWeight: 'Saisis un nombre entier de 1 à 9 pour au moins une personne.',
			empty: 'Saisis au moins un montant.',
			noMembers: 'Choisis au moins une personne concernée.',
		},
	},
} satisfies Catalog<typeof de>;
