import type { Catalog } from '../catalog';
import type de from '../de/offline';
import failure from './offline-failure';

export default {
	failure,
	state: {
		reviewRequired: 'La saisie est peut-être déjà enregistrée, mais pas ta dernière modification.',
		replayExpired: 'La saisie est peut-être déjà enregistrée, vérifie dans la coloc.',
		invalidActionTime: 'La saisie est peut-être déjà enregistrée, vérifie dans la coloc.',
		serverCheck: '{detail}',
		imageMissing: 'La photo n’est plus sur cet appareil.',
		imageRemoved: 'La photo correspondante n’existe plus.',
		recurringAdvance:
			'La dépense est enregistrée, mais pas encore la prochaine échéance des frais fixes.',
		reauth: 'Connecte-toi pour l’envoyer.',
		idempotency: 'Cela n’a pas encore fonctionné, un nouvel essai aura lieu plus tard.',
	},
	copy: {
		synced: '{count, plural, one {# modification envoyée.} other {# modifications envoyées.}}',
		remaining:
			'{count, plural, one {# modification encore en attente.} other {# modifications encore en attente.}}',
		syncedAndRemaining: '{synced} {remaining}',
		syncedOffline:
			'{count, plural, one {# modification envoyée.} other {# modifications envoyées.}}',
		replayUnsupported:
			'Ce navigateur ne peut rien envoyer d’ici. Ouvre ManaWG en https dans un navigateur récent.',
		nothingLeft: 'Tout est envoyé.',
		nothingSynced: 'Rien n’est encore envoyé, tout reste enregistré.',
		syncNotStarted: 'Cela n’a pas fonctionné, tout reste enregistré.',
	},
	summary: {
		verbatim: '{text}',
		shopping: { title: 'Liste de courses', fallback: 'Nouvel article', itemFallback: 'Article' },
		shoppingUpdate: '{bought, select, yes {Cocher {name}} other {Remettre {name} sur la liste}}',
		announcement: { title: 'Annonces', fallback: 'Nouvelle annonce' },
		absence: { title: 'Planning ménage', detail: 'Absence' },
		chore: { title: 'Planning ménage', fallback: 'Nouvelle tâche' },
		choreComplete: { title: 'Planning ménage', detail: 'Cocher la tâche' },
		expense: { title: 'Dépenses', fallback: 'Nouvelle dépense' },
		expenseUpdate: { title: 'Dépense modifiée', fallback: 'Dépense' },
		recurring: { title: 'Frais fixes', fallback: 'Nouveaux frais fixes' },
		recurringAdvance: { title: 'Frais fixes', detail: 'Prochaine échéance' },
	},
	queue: {
		title: 'Non envoyé',
		waiting: 'L’envoi se fera dès ton retour en ligne.',
		meta: '{place}, {time}',
		send: 'Envoyer',
		edit: 'Modifier',
		editLabel: 'Modifier\u00a0: {name}',
		look: 'Vérifier',
		lookLabel: '{name}\u00a0: vérifier dans la coloc',
		withoutPhoto: 'Envoyer sans photo',
		withoutPhotoLabel: '{name}\u00a0: envoyer sans photo',
		discard: 'Abandonner',
		discardLabel: 'Abandonner\u00a0: {name}',
		discardTitle: 'Abandonner la saisie\u00a0?',
		discardBody: 'L’envoi de «\u00a0{name}\u00a0» n’a pas eu lieu et la saisie sera perdue.',
		keep: 'Conserver',
		draftExists:
			'Le formulaire contient une saisie en cours. Enregistre-la ou abandonne-la d’abord.',
		storageBlocked: 'Ton navigateur ne permet pas d’enregistrer pour le moment.',
	},
} satisfies Catalog<typeof de>;
