import type { Catalog } from '../catalog';
import type de from '../de/expenses-import';

export default {
	title: 'Importer des dépenses',
	shortTitle: 'Import',
	back: 'Retour aux dépenses',
	stepOf: 'Étape {step} sur 5',
	progressAria: 'Import\u00a0: étape {step} sur 5',
	boundary: {
		title: 'L’import ne se charge pas pour le moment',
	},
	actions: {
		back: 'Retour',
		next: 'Continuer',
		import: 'Importer {count, plural, one {# dépense} other {# dépenses}}',
		importing: 'Import en cours…',
		toExpenses: 'Voir les dépenses',
		again: 'Importer à nouveau',
	},
	source: {
		heading: 'D’où viennent les dépenses\u00a0?',
		hint: 'Exporte depuis cette appli les données de votre groupe dans un fichier. Tu choisiras le fichier à l’étape suivante.',
		splitwise: { title: 'Splitwise', hint: 'Fichier CSV' },
		splid: { title: 'Splid', hint: 'Fichier CSV' },
		tricount: { title: 'Tricount', hint: 'Enregistre la feuille de calcul en CSV' },
		settleup: { title: 'Settle Up', hint: 'Fichier CSV' },
		screenshot: { title: 'Photo ou capture d’écran', hint: 'Ticket de caisse ou liste' },
	},
	input: {
		headingImage: 'Quelle image\u00a0?',
		headingFile: 'Fichier de {source}',
		screenshot: {
			ariaLabel: 'Choisir une capture d’écran',
			fallback: 'Choisir une image',
			hint: 'Photo ou capture d’écran jusqu’à 10\u00a0Mo, montants en euros uniquement',
			change: 'Choisir une autre image',
			running: 'Lecture de l’image. Cela peut prendre jusqu’à 30 secondes.',
			summary: 'Vérifie ou corrige le résultat',
			label: 'Données reconnues',
			placeholder: 'Vérifie et corrige le résultat ici',
		},
		csv: {
			ariaLabel: 'Choisir un fichier CSV',
			fallback: 'Choisir un fichier',
			hint: 'Fichier d’export jusqu’à 5\u00a0Mo',
			change: 'Choisir un autre fichier',
			summary: 'Ou coller le contenu',
			label: 'Contenu de l’export',
			placeholder: 'Colle ici le contenu de ton export',
		},
		errors: {
			imageTooLarge: 'L’image est trop grande (10\u00a0Mo max.).',
			csvTooLarge: 'Le fichier CSV est trop volumineux (5\u00a0Mo max.).',
			fileUnreadable: 'Impossible de lire le fichier. Choisis-le de nouveau.',
			ocrNeedsReload:
				'Impossible de charger la reconnaissance de texte. Vérifie ta connexion internet et recharge la page avant de réessayer.',
			ocrInit:
				'Impossible de démarrer la reconnaissance de texte. Vérifie ta connexion internet et réessaie.',
			ocrFailed: 'La reconnaissance de texte a échoué. Essaie avec une image plus nette.',
		},
	},
	mapping: {
		heading: 'Qui est qui\u00a0?',
		open: 'Associe les noms qui restent.',
		fuzzy: 'Certains noms ont été associés seulement par ressemblance. Vérifie-les.',
		allRecognised: 'Tous les noms ont été reconnus automatiquement. Vérifie-les.',
		noNames: 'Aucun nom trouvé.',
		suggestion: 'Suggestion, à vérifier',
		selectAria: 'Choisir un membre pour {name}',
		unassigned: 'Associer',
		skip: 'Ignorer',
		skipHint:
			'Les dépenses avec {name} ne sont pas importées, par exemple parce que cette personne a quitté la coloc.',
		required: 'Choisis un membre de la coloc.',
		shared: '{other} correspond déjà à {member}. Les deux parts vont à {member}.',
	},
	preview: {
		heading: 'Tout est correct\u00a0?',
		selected: 'Dépenses sélectionnées\u00a0: {count} sur {total}',
		hint: 'Vérifie les montants et les parts. Décoche les entrées dont tu ne veux pas.',
		skipDuplicates: 'Ignorer les doublons',
		skipDuplicatesHint: 'Même date, description, montant et payeur.',
		listAria: 'Aperçu de l’import',
		entryAria: 'Importer l’entrée {number}',
		paidBy: 'payé par {name}',
		splitAria: 'Répartition',
		each: '{amount} chacun',
		rejectedTitle:
			'{count, plural, one {# ligne n’a pas pu être lue} other {# lignes n’ont pas pu être lues}}',
		rejectedDetails: 'Afficher les détails',
		rejectedRow: 'Ligne {line}\u00a0: {description} ({reason})',
	},
	result: {
		heading:
			'{count, plural, =0 {Rien n’a été importé} one {# dépense importée} other {# dépenses importées}}',
		skipped: '{count, plural, one {# entrée ignorée} other {# entrées ignorées}}',
		warningFailed:
			'L’import a été enregistré, mais la notification à la coloc n’a pas pu être envoyée à tout le monde.',
		warningUnknown:
			'L’import a été enregistré, mais l’envoi de la notification à la coloc n’a pas pu être confirmé.',
		rejectedTitle: 'Entrées non importées',
		rejectedEntry: 'Entrée {number}',
	},
	leave: {
		title: 'Abandonner la saisie de l’import\u00a0?',
		description:
			'Les données et les associations saisies jusqu’ici seront perdues. Aucune nouvelle dépense ne sera importée.',
		keep: 'Continuer',
		discard: 'Abandonner',
	},
	history: {
		title: 'Imports précédents',
		loadFailed: 'Impossible de charger les imports précédents.',
		splitwise: 'Splitwise',
		splid: 'Splid',
		tricount: 'Tricount',
		settleup: 'Settle Up',
		screenshot: 'Capture d’écran',
		other: 'Import',
		description: '{source} du {date}',
		entry: '{count, plural, one {# dépense} other {# dépenses}}, {date}',
		by: 'par {author}',
	},
	undo: {
		button: 'Annuler l’import',
		title: 'Annuler l’import\u00a0?',
		body: 'Toutes les dépenses de cet import seront supprimées.',
		confirm: 'Supprimer',
		actionsAria: 'Autres actions\u00a0: import {description}',
		cancel: 'Annuler',
		doneTitle: 'Import annulé',
		removed:
			'{count, plural, one {# dépense a été supprimée} other {# dépenses ont été supprimées}}',
		doneUnknown: 'Import annulé.',
		done: 'Import annulé\u00a0: {count, plural, one {# dépense supprimée} other {# dépenses supprimées}}.',
		errors: {
			settled:
				'Certaines parts de cet import sont déjà payées. Si les dépenses sont erronées, supprime-les une par une.',
			notOwner: 'Seule la personne qui a importé, ou un admin, peut annuler cet import.',
			notFound: 'Cet import n’existe plus.',
			fallback: 'Impossible d’annuler l’import.',
		},
	},
	errors: {
		failedPreview: 'Échec de l’aperçu',
		failedImport: 'Échec de l’import',
		keyUnavailable: 'Impossible d’envoyer l’import de manière fiable. Réessaie.',
		rateLimited: 'Trop de tentatives d’import. Patiente un instant et réessaie.',
		retryLater: 'Impossible de traiter l’import pour le moment. Réessaie bientôt.',
		sessionExpired: 'Rouvre la coloc pour que ton adhésion se charge.',
		wgUnavailable: 'Coloc introuvable. Rouvre le lien actuel de la coloc.',
		invalidShareCode: 'Le lien de la coloc n’est pas valide. Rouvre la coloc.',
		authInvalidated: 'Tu ne fais plus partie de cette coloc. Rejoins-la de nouveau.',
		memberDeactivated: 'Ton adhésion n’est plus active. Rejoins de nouveau la coloc.',
		memberNotInWg:
			'Au moins une association ne fait plus partie de cette coloc. Vérifie les associations.',
		mappingIncomplete: 'Associe chaque nom à un membre de la coloc.',
		payloadChanged: 'La saisie a changé depuis l’aperçu. Crée de nouveau l’aperçu.',
		payloadTooLarge:
			'Le fichier est trop volumineux. Choisis un fichier plus petit (CSV jusqu’à 5\u00a0Mo, image jusqu’à 10\u00a0Mo).',
		tooManyRows:
			'Le fichier contient trop de lignes (2\u00a0000 max.). Divise l’export en plusieurs fichiers.',
		emptyPayload: 'Aucune dépense trouvée. Vérifie le contenu et réessaie.',
		noneFromSource: 'Ce fichier ne contient aucune dépense de {source}.',
		rowsUnreadable:
			'Aucune ligne du fichier n’a pu être lue. Vérifie la date, le montant et le payeur dans le fichier.',
		invalidSkipIndexes: 'La sélection n’est plus à jour. Rouvre l’aperçu.',
		previewHashRequired: 'L’aperçu est manquant. Crée-le de nouveau.',
		invalidBody: 'Impossible de lire les données de l’import. Vérifie l’export et réessaie.',
		payerUnmapped: 'Impossible d’associer le payeur. Vérifie les associations.',
		noValidSplits: 'Aucune répartition valide trouvée. Vérifie les parts.',
		splitSumMismatch: 'La somme des parts ne correspond pas au total. Vérifie le fichier.',
		paidByMustIncludeCaller:
			'Tu ne peux importer que les dépenses que tu as payées ou auxquelles tu participes. L’admin importe l’historique complet de la coloc.',
		insertFailed: 'Impossible d’enregistrer cette entrée. Réessaie.',
		importInsertFailed: 'Impossible d’enregistrer l’import pour le moment. Réessaie bientôt.',
		fallback: 'Impossible de terminer l’import. Réessaie.',
	},
	recovery: {
		mapping: 'Vérifier les associations',
		preview: 'Ouvrir l’aperçu',
		input: 'Corriger la saisie',
		retry: 'Réessayer',
	},
	rejected: {
		dateInvalid: 'Date illisible',
		amountInvalid: 'Montant illisible',
		noParticipants: 'Aucune personne concernée',
		payerMissing: 'Payeur manquant',
		multiplePayers: 'Plusieurs payeurs, à saisir à la main',
		incomeUnsupported: 'Revenu, à saisir à la main',
		currencyUnsupported: 'Devise étrangère, seul l’EUR est importé',
		fallback: 'Ligne impossible à importer',
	},
	warnings: {
		quoted: '«\u00a0{name}\u00a0»',
		list: '{head}, {tail}',
		unknownColumns:
			'{count, plural, one {La colonne {columns} n’a pas été reconnue et a été ignorée.} other {Les colonnes {columns} n’ont pas été reconnues et ont été ignorées.}}',
		splitsDrift: 'La répartition différait légèrement du total et a été ajustée automatiquement.',
		splitsDiscarded:
			'La répartition personnalisée différait trop du total et a été abandonnée. Le montant est réparti à parts égales.',
		paymentRow:
			'Remboursement, pas une dépense. Ignore cette ligne si tu ne veux pas qu’elle figure dans les comptes.',
		ocr: 'Lu à partir de l’image\u00a0: vérifie la date, le montant et le payeur. La dépense est attribuée au payeur uniquement, aucun montant à régler n’est donc créé.',
		fallback: 'Vérifie cette ligne.',
	},
} satisfies Catalog<typeof de>;
