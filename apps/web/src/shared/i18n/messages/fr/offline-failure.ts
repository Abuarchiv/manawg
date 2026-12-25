import type { Catalog } from '../catalog';
import type de from '../de/offline-failure';

export default {
	noConnection: {
		title: 'Pas de connexion',
		detail: 'L’envoi se fera dès ton retour en ligne.',
	},
	rateLimited: {
		title: 'Patiente un instant',
		detail: 'C’était trop d’un coup, un nouvel essai aura lieu dans un instant.',
	},
	tooLarge: {
		title: 'Trop volumineux',
		detail: 'La photo ou le texte est trop volumineux.',
	},
	accessMissing: {
		title: 'Pas d’accès',
		detail: 'Tu n’as pas accès à cette coloc pour le moment.',
	},
	sessionExpired: {
		title: 'Session fermée',
		detail: 'Connecte-toi pour l’envoyer.',
	},
	targetGone: {
		title: 'Introuvable',
		detail: 'Cette saisie n’existe plus dans la coloc.',
	},
	serverNotReady: {
		title: 'Injoignable pour l’instant',
		detail: 'ManaWG est injoignable, un nouvel essai aura lieu dans un instant.',
	},
	syncFailed: {
		title: 'Non envoyé',
		detail: 'Cela n’a pas fonctionné, un nouvel essai aura lieu plus tard.',
	},
	rejected: {
		title: 'Refusé',
		detail: 'La saisie n’a pas été acceptée sous cette forme.',
	},
	maintenance: {
		title: 'Maintenance',
		detail: 'ManaWG est en maintenance, l’envoi se fera ensuite.',
	},
	memberInvalid: {
		title: 'Plus dans la coloc',
		detail: 'Tu ne fais plus partie de cette coloc.',
	},
	movedOut: {
		title: 'Départ enregistré',
		detail: 'Ton départ de cette coloc est enregistré.',
	},
	memberInAction: {
		title: 'Un membre est parti',
		detail: 'Une personne de cette saisie ne fait plus partie de la coloc.',
	},
	flatLinkInvalid: {
		title: 'Lien plus valable',
		detail: 'Le lien vers cette coloc n’est plus valable.',
	},
	templateMissing: {
		title: 'Frais fixes supprimés',
		detail: 'Ces frais fixes n’existent plus.',
	},
	recurringPaused: {
		title: 'Frais fixes en pause',
		detail: 'Ces frais fixes ont été mis en pause entre-temps.',
	},
	shoppingMissing: {
		title: 'Plus sur la liste',
		detail: 'Cet article n’est plus sur la liste de courses.',
	},
	templateChanged: {
		title: 'Frais fixes modifiés',
		detail: 'Quelqu’un a modifié ces frais fixes entre-temps.',
	},
	shoppingChanged: {
		title: 'Article modifié',
		detail: 'Quelqu’un a modifié cet article de la liste de courses entre-temps.',
	},
	choreChanged: {
		title: 'Tâche modifiée',
		detail: 'La tâche est déjà faite ou c’est au tour de quelqu’un d’autre.',
	},
	choreMissing: {
		title: 'Tâche supprimée',
		detail: 'La tâche n’est plus dans le planning ménage.',
	},
	expenseChanged: {
		title: 'Dépense modifiée',
		detail: 'Quelqu’un a modifié la dépense entre-temps.',
	},
	expenseSettled: {
		title: 'Déjà réglé',
		detail: 'Une partie de la dépense est déjà réglée.',
	},
	recurringAdvanced: {
		title: 'Déjà ajouté',
		detail: 'Ces frais fixes figurent déjà dans les dépenses.',
	},
	expenseMissing: {
		title: 'Dépense supprimée',
		detail: 'La dépense n’existe plus.',
	},
	splitMissing: {
		title: 'Part supprimée',
		detail: 'La part n’existe plus.',
	},
	imageInvalid: {
		title: 'Vérifie la photo',
		detail: 'La photo ne peut pas être envoyée.',
	},
	amountInvalid: {
		title: 'Vérifie le montant',
		detail: 'Le montant n’est pas correct.',
	},
	currencyInvalid: {
		title: 'Vérifie la devise',
		detail: 'Les dépenses se saisissent uniquement en euros.',
	},
	splitsInvalid: {
		title: 'Vérifie la répartition',
		detail: 'La répartition ne correspond pas au montant.',
	},
	entryInvalid: {
		title: 'Vérifie la saisie',
		detail: 'Il manque quelque chose dans la saisie ou un élément n’est pas correct.',
	},
	kindInvalid: {
		title: 'Vérifie la catégorie',
		detail: 'Cette catégorie n’existe pas dans les annonces.',
	},
	sourceInvalid: {
		title: 'Vérifie le lien',
		detail: 'Le lien de l’annonce n’est plus valable.',
	},
	quantityInvalid: {
		title: 'Vérifie la quantité',
		detail: 'La quantité est trop longue.',
	},
	dateInvalid: {
		title: 'Vérifie la date',
		detail: 'La date n’est pas correcte.',
	},
	absenceOverlaps: {
		title: 'Absence déjà prévue',
		detail: 'Une absence est déjà enregistrée pour cette personne à ces dates.',
	},
	actionInvalid: {
		title: 'Vérifie la saisie',
		detail:
			'La saisie n’est pas compatible avec la nouvelle version de l’appli, ajoute-la à nouveau.',
	},
	targetInvalid: {
		title: 'Vérifie la saisie',
		detail: 'La saisie correspondante est introuvable.',
	},
	statusInvalid: {
		title: 'Vérifie le statut',
		detail: 'Impossible de cocher.',
	},
	intervalInvalid: {
		title: 'Vérifie l’intervalle',
		detail: 'L’intervalle entre les dates n’est pas correct.',
	},
	reasonInvalid: {
		title: 'Vérifie le motif',
		detail: 'Le motif est trop long.',
	},
	choreIncomplete: {
		title: 'Peut-être déjà fait',
		detail: 'La tâche est peut-être déjà cochée, vérifie dans le planning ménage.',
	},
	expenseIncomplete: {
		title: 'Peut-être déjà enregistré',
		detail: 'La dépense est peut-être déjà enregistrée, vérifie dans les dépenses.',
	},
	saveUnconfirmed: {
		title: 'Peut-être déjà enregistré',
		detail: 'La saisie est peut-être déjà enregistrée, vérifie dans la coloc.',
	},
	removeUnconfirmed: {
		title: 'Peut-être déjà supprimé',
		detail: 'La saisie est peut-être déjà supprimée, vérifie dans la coloc.',
	},
	updateUnconfirmed: {
		title: 'Peut-être déjà modifié',
		detail: 'La modification est peut-être déjà enregistrée, vérifie dans la coloc.',
	},
} satisfies Catalog<typeof de>;
