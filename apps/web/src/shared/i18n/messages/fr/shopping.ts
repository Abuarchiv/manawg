import type { Catalog } from '../catalog';
import type de from '../de/shopping';

export default {
	errorPage: {
		title: 'Les courses ne se chargent pas pour le moment',
	},
	page: {
		supplies: {
			title: 'Réserves',
			empty: 'Voir en un coup d’œil ce qu’il y a à la maison',
			full: '{count, plural, one {# article} other {# articles}}',
		},
		title: 'Courses',
		reload: 'Recharger la liste',
	},
	load: { list: 'Impossible de charger la liste de courses' },
	trip: {
		action: 'Je vais faire les courses',
		told: 'Les autres sont au courant',
		nobody:
			'Personne ne reçoit cette notification pour l’instant. Demande plutôt directement aux autres.',
		unsure: 'Pas sûr que le message soit arrivé.',
		offline: 'Il te faut une connexion pour ça.',
		failed: 'Envoi impossible. Réessaie dans un instant.',
		behind:
			'{self, select, yes {C’est toi qui dois le plus : à ton tour de payer.} other {{name} doit le plus : à son tour de payer.}}',
		ask: 'Demander dans le chat',
		askDraft: 'Je vais faire les courses. Il vous faut quelque chose ?',
	},
	suggestions: {
		lowStock: 'Bientôt à court',
		frequent: 'Souvent acheté',
		earlier: 'Déjà acheté',
		staples: 'Suggestions',
		quick: { milk: 'Lait', bread: 'Pain', coffee: 'Café', toiletPaper: 'Papier toilette' },
		addAria: 'Ajouter {name}',
		added: '{name}\u00a0: ajouté.',
	},
	list: {
		sectionLabel: 'Articles de courses',
		showMore: 'Voir plus ({count, number})',
		bought: '{count, plural, one {# acheté} other {# achetés}}',
		clearBought: 'Tout retirer',
		clearBoughtAria: 'Tout retirer ({count, plural, one {# acheté} other {# achetés}})',
	},
	stage: {
		count: '{count, number}',
		open: '{count, plural, one {article à acheter} other {articles à acheter}}',
		allBought: 'Tout est acheté',
		empty: 'La liste est vide',
		next: 'Que manque-t-il encore\u00a0?',
		byYou: 'dont {count, number} par toi',
	},
	row: {
		checkReopenAria: 'Remettre {name} sur la liste',
		checkCompleteAria: 'Marquer {name} comme acheté',
		saving: 'Enregistrement…',
		sentLater: 'Sera envoyé plus tard',
		addedBy: '{who, select, self {Ajouté par toi} other {Ajouté par {name}}}',
		boughtBy: '{who, select, self {par toi} other {par {name}}}',
		actionsAria: 'Actions sur l’article\u00a0: {name}',
	},
	sheet: {
		name: 'Nom',
		quantity: 'Quantité (facultatif)',
		addedBy: 'Ajouté par',
		boughtBy: 'Acheté par',
		you: 'Toi',
		save: 'Enregistrer',
		saving: 'Enregistrement…',
		markBought: 'Marquer comme acheté',
		reopen: 'Remettre sur la liste',
		menuAria: 'Plus d’actions\u00a0: {name}',
		remove: 'Retirer l’article',
		removeTitle: 'Supprimer définitivement «\u00a0{name}\u00a0»\u00a0?',
		removeBody: 'Cette action est irréversible.',
		removeConfirm: 'Supprimer définitivement',
		removing: 'Suppression…',
		cannotRemove:
			'{known, select, yes {Le retrait est réservé à {name} ou à un admin.} other {Le retrait est réservé aux admins.}}',
	},
	paste: {
		title: 'Coller une liste',
		confirm: 'Ajouter {count, number}',
		asText: 'Coller comme texte',
		skipped: 'Déjà sur la liste\u00a0: {names}',
		rest: '{count, plural, one {# autre article} other {# autres articles}}\u00a0: colle à nouveau la liste ensuite.',
		nothingNew: 'Tout est déjà sur la liste.',
	},
	addBar: {
		placeholder: 'Ajouter un article',
		example: 'p. ex. 2 avocats',
		nameAria: 'Nom de l’article',
		addAria: 'Ajouter l’article',
	},
	receipt: {
		inCart: '{count, number} au panier',
		cta: 'Ajouter une dépense',
		dismiss: 'Pas maintenant',
		description: 'Courses\u00a0: {names}',
	},
	skeleton: { loadingAria: 'Chargement de la liste de courses' },
	clearDialog: {
		title: 'Retirer les articles achetés\u00a0?',
		description:
			'{count, plural, one {# article acheté sera supprimé} other {# articles achetés seront supprimés}} définitivement pour toute la coloc. Les articles à acheter restent.',
		cancel: 'Annuler',
		confirm: 'Retirer',
	},
	errors: {
		sentence: '{subject}.',
		addSubject: 'Impossible d’enregistrer l’article',
		nameInvalid: 'Le nom doit comporter de 1 à {max} caractères.',
		quantityInvalid: 'La quantité peut comporter au maximum {max} caractères.',
		statusInvalid: 'Le statut n’est pas valide.',
		requestInvalid: 'La demande n’était pas valide.',
		insertFailed: 'Vérifie la liste de courses et réessaie.',
		addFallback: 'Impossible d’ajouter l’article. Réessaie dans un instant.',
		idInvalid: 'Cet article ne peut plus être identifié.',
		subjectChecked: 'Impossible de cocher «\u00a0{name}\u00a0»',
		subjectReopened: 'Impossible de remettre «\u00a0{name}\u00a0» sur la liste',
		subjectRemoved: 'Impossible de retirer «\u00a0{name}\u00a0»',
		subjectChanged: 'Impossible de modifier «\u00a0{name}\u00a0»',
		actionFallback: '{subject}. Réessaie dans un instant.',
		duplicate: '«\u00a0{name}\u00a0» est déjà sur la liste.',
		duplicateWithQuantity:
			'«\u00a0{name}\u00a0» est déjà sur la liste. Touche l’article pour modifier la quantité.',
		onList:
			'Déjà sur la liste\u00a0: {names}.{amounts, select, yes { Les nouvelles quantités n’ont pas été reprises. Touche un article pour les modifier.} other {}}',
		clearNotAdmin: 'Seuls les admins peuvent retirer les articles achetés pour toute la coloc.',
		clearSubject: 'Impossible de retirer les articles achetés',
	},
	toggle: {
		itemGone: 'Cet article n’existe plus et a été retiré de ta liste.',
		queueBlocked:
			'Sans internet, ce navigateur ne peut rien enregistrer. La modification n’a pas été appliquée.',
		statusChanged: 'L’état de l’article a changé. Vérifie la liste actualisée.',
		pendingChange:
			'«\u00a0{name}\u00a0» a une modification pas encore envoyée. Tu la trouveras dans les réglages, sous «\u00a0Données\u00a0».',
		versionMissing: 'L’article est en cours d’actualisation. Vérifie la liste et réessaie.',
		keyUnavailable: 'Impossible d’enregistrer l’état de l’article de façon fiable. Réessaie.',
	},
	removal: {
		storageBlocked:
			'Le navigateur bloque le stockage de cette page. Impossible de retirer l’article.',
		notAllowed: 'Seule la personne qui a ajouté l’article ou un admin de la coloc peut le retirer.',
		cleared: 'Articles achetés retirés.',
	},
	edit: {
		nameEmpty: 'Le nom ne peut pas être vide.',
		waitingForSync: 'Cet article n’a pas encore été envoyé. Tu pourras le modifier ensuite.',
		versionMissing: 'L’article est en cours d’actualisation. Réessaie dans un instant.',
		changed: 'L’article a changé. Vérifie la version actualisée et réessaie.',
		needsConnection: 'Il faut une connexion pour modifier.',
	},
	add: {
		keyUnavailable: 'Impossible d’enregistrer l’article de façon fiable. Réessaie.',
		retryHint: 'Impossible d’ajouter l’article. Vérifie s’il est déjà sur la liste, puis réessaie.',
		queueBlocked:
			'Sans internet, ce navigateur ne peut rien enregistrer. Laisse le texte tel quel et réessaie plus tard.',
		draftCleanupFailedOffline:
			'Enregistré, mais l’ancien brouillon n’a pas pu être supprimé. Tu le trouveras dans les réglages, sous «\u00a0Données\u00a0».',
		draftCleanupFailed: 'Enregistré, mais l’ancien brouillon n’a pas pu être supprimé.',
		queueEditAlreadySent: 'L’article a déjà été envoyé. Vérifie la liste.',
		deliveryFailed: 'Enregistré. Certaines notifications push n’ont pas pu être envoyées.',
		deliveryUnknown: 'Enregistré. L’envoi des notifications push n’a pas pu être confirmé.',
	},
} satisfies Catalog<typeof de>;
