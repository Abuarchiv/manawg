import type { Catalog } from '../catalog';
import type de from '../de/expenses-recurring';

export default {
	page: {
		title: 'Frais fixes',
		counter: 'Actifs\u00a0: {active, number}, au total\u00a0: {total, number}',
		perMonth: 'Par mois',
		add: 'Ajouter des frais fixes',
		skeletonLabel: 'Chargement des frais fixes',
		loadError: {
			lead: 'Impossible de charger les frais fixes',
			retry: 'Recharger les frais fixes',
		},
		boundary: {
			title: 'Les frais fixes ne se chargent pas pour le moment',
		},
	},
	deleteDialog: {
		title: 'Supprimer les frais fixes\u00a0?',
		description:
			'«\u00a0{description}\u00a0» sera supprimé. Les dépenses déjà enregistrées sont conservées.',
		cancel: 'Annuler',
		confirm: 'Supprimer',
	},
	notice: {
		created: 'Ajouté\u00a0: {name}',
		updated: 'Enregistré\u00a0: {name}',
		resumed: 'Réactivé\u00a0: {name}',
		paused: 'En pause\u00a0: {name}',
		undo: 'Annuler',
		deleted: 'Supprimé\u00a0: {name}',
		resumeFailed: 'Impossible de réactiver {name}',
		pauseFailed: 'Impossible de mettre {name} en pause',
		deleteFailed: 'Impossible de supprimer {name}',
		keyUnavailable:
			'Impossible d’enregistrer le modèle de frais fixes de manière fiable. Réessaie.',
	},
	list: {
		next: 'Prochains paiements',
		paused: 'En pause',
		prorated: 'Les frais moins fréquents comptent ci-dessus pour leur part mensuelle.',
		monthlyPart:
			'{name} compte pour {amount} par mois.{involved, select, yes { Ta part est de {own}.} other {}}',
		emptyTitle: 'Pas encore de frais fixes',
		emptyHint: 'Ajoute ce qui revient chaque mois. ManaWG l’enregistre comme dépense à l’échéance.',
		suggestions: 'Suggestions',
		suggestion: {
			rent: 'Loyer',
			electricity: 'Électricité',
			internet: 'Internet',
			streaming: 'Netflix',
		},
	},
	missing: {
		row: '{what}\u00a0: réparti sans {names}',
		several: '{count, number} frais fixes',
		rowDetail: 'Voir les parts',
		title: 'Ajouter à la répartition',
		hint: 'S’applique à partir du prochain paiement. Les dépenses déjà enregistrées ne changent pas.',
		each: 'Par personne\u00a0: {after} au lieu de\u00a0{before}',
		person: '{name}\u00a0: {after} au lieu de\u00a0{before}',
		newPerson: '{name}\u00a0: {after}',
		range: '{low} à\u00a0{high}',
		custom: 'Les montants sont personnalisés ici. Modifie-les toi-même.',
		edit: 'Ouvrir',
		add: '{count, plural, one {Ajouter {name}} other {Ajouter tout le monde}}',
		leave: 'Laisser ainsi',
		added: '{names} {count, plural, one {participe} other {participent}} désormais',
		you: 'Tu n’y es pas encore. {names} peut t’ajouter.',
	},
	found: {
		row: 'Ajouter «\u00a0{name}\u00a0» aux frais fixes\u00a0?',
		detail: '{amount}, saisi {count, number} fois à un mois d’intervalle',
		dismiss: 'Masquer la suggestion pour {name}',
	},
	row: {
		openDetails: 'Ouvrir les détails\u00a0:',
		unknownPayer: 'inconnu',
		next: '{payer, select, you {{day}, tu paies} other {{day}, {name} paie}}',
		status: {
			pausedMovedOut: 'En pause, quelqu’un a quitté la coloc',
			paused: 'En pause',
			notBooked: 'Non enregistrés',
			overdue: '{payer}, en retard depuis le {date}',
		},
		you: 'Toi',
		interval: '{months, plural, =1 {tous les mois} =12 {tous les ans} other {tous les # mois}}',
		ownShare: 'Ta part\u00a0: {amount}',
		withoutYou: 'Sans toi',
		movedOutWillPause: 'Frais fixes mis en pause\u00a0: {titles}',
		movedOutPaused:
			'En pause, car un membre qui partage ces frais a quitté la coloc. Ajuste les parts, puis réactive-les.',
		movedOutBlocked:
			'Non enregistrés, car un membre qui partage ces frais a quitté la coloc. Ajuste les parts ou mets les frais en pause.',
		resume: 'Réactiver',
		pause: 'Mettre en pause',
		editLabel: 'Modifier {description}',
		notAllowed:
			'Seuls la personne qui a créé ces frais fixes ou un admin de la coloc peuvent les modifier, les mettre en pause ou les supprimer.',
	},
	detail: {
		nextBooking: 'Prochain paiement',
		perMonth: 'Par mois',
		edit: 'Modifier',
		more: 'Autres actions\u00a0: {description}',
	},
	modal: {
		createTitle: 'Nouveaux frais fixes',
		editTitle: 'Modifier les frais fixes',
		discardTitle: 'Abandonner les modifications\u00a0?',
		discardBody:
			'Les modifications non enregistrées de ces frais fixes seront perdues à la fermeture. Rien n’est enregistré.',
		keepEditing: 'Continuer',
		discard: 'Abandonner',
	},
	form: {
		description: 'Description',
		descriptionPlaceholder: {
			groceries: 'p. ex. Panier de légumes',
			household: 'p. ex. Femme de ménage',
			housing: 'p. ex. Loyer',
			leisure: 'p. ex. Netflix',
			transport: 'p. ex. Autopartage',
			other: 'p. ex. Assurance',
		},
		amount: 'Montant de chaque paiement',
		paidBy: 'Payé par',
		you: 'Toi',
		interval: 'Fréquence',
		every: '{months, plural, =1 {Chaque mois} =12 {Chaque année} other {Tous les # mois}}',
		firstDue: 'Première échéance',
		dueEmpty: 'Choisis un jour',
		nextDue: 'Prochaine échéance',
		missedBookings:
			'Ce jour est déjà passé. {count, plural, one {# paiement manqué sera ajouté} other {# paiements manqués seront ajoutés}} et la coloc recevra un message.',
		create: 'Ajouter les frais fixes',
		save: 'Enregistrer',
		error: {
			description: 'Saisis une courte description.',
			dueMissing: 'L’échéance est manquante.',
			dueOutOfRange: 'Choisis une date au plus un an en arrière et au plus dix ans en avant.',
			amountPositive: 'Saisis un montant supérieur à {zero}, p. ex. {example}.',
			amountDecimals:
				'{digits, plural, =0 {Saisis le montant sans décimales.} one {# décimale au maximum.} other {# décimales au maximum.}}',
			amountMax: 'Le montant ne peut pas dépasser {max}.',
			noMembers: 'Il n’y a aucun membre.',
			invalidShare:
				'Au moins une part n’est pas valide. Saisis un montant valide ou laisse le champ vide.',
			invalidWeight: 'Saisis un nombre entier de 1 à 9 pour au moins une personne.',
			splitsEmpty: 'La répartition est vide. Saisis au moins un montant.',
		},
	},
	split: {
		legend: 'Répartition',
		open: 'Modifier la répartition',
		equalSummary: '{count, plural, one {# personne} other {# personnes}}',
		modeLabel: 'Répartition de ces frais fixes',
		equal: 'À parts égales',
		manual: 'Manuelle',
		shares: 'Parts',
		weightHint: 'Donne à chaque personne un poids de 1 à 9. Laisse vide si elle n’a aucune part.',
		sumHintNoTotal: 'La somme des parts doit être égale au montant total.',
		sumHint:
			'{sum} répartis sur {total}, {state, select, match {le compte est bon} short {il reste {amount}} other {{amount} en trop}}',
	},
	errors: {
		saveCreated: 'Impossible d’ajouter les frais fixes',
		saveUpdated: 'Impossible de mettre à jour les frais fixes',
		action: 'Impossible d’enregistrer la modification',
		delete: 'Impossible de supprimer les frais fixes',
		actionFallback: '{subject}. Réessaie dans un instant.',
		notOwner:
			'Seuls la personne qui a créé ces frais fixes ou un admin de la coloc peuvent le faire.',
		gone: 'Ces frais fixes n’existent plus. Recharge la liste.',
		currencyFixed:
			'La devise de frais fixes ne peut pas être changée. Supprime-les et crée-les à nouveau.',
		invalidRequest: 'La demande n’était pas valide.',
		memberNotInWg: 'Au moins un membre ne fait plus partie de cette coloc.',
		paidByMustIncludeCaller:
			'Pour modifier le montant, le payeur ou les parts, tu dois payer toi-même ou avoir une part supérieure à zéro.',
		changedSave:
			'Ces frais fixes ont été enregistrés comme dépense ou modifiés entre-temps. La liste a été rechargée. Modifie-les de nouveau.',
		changedAction:
			'Ces frais fixes viennent d’être enregistrés comme dépense ou modifiés. La liste a été rechargée. Réessaie.',
		amountInvalid: 'Vérifie le montant.',
		descriptionInvalid: 'Saisis une description.',
		intervalInvalid: 'Choisis un intervalle valide.',
		dueDateInvalid: 'Vérifie la prochaine échéance.',
		splitsMismatch:
			'Les montants ne correspondent pas\u00a0: la somme des parts doit être égale au total.',
		idInvalid: 'Impossible d’identifier l’entrée.',
		deleteFailed: 'Recharge la liste et vérifie que l’entrée existe encore.',
	},
} satisfies Catalog<typeof de>;
