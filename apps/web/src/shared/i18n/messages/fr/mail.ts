import type { Catalog } from '../catalog';
import type de from '../de/mail';

export default {
	shell: {
		linkFallback: 'Si le bouton ne fonctionne pas\u00a0: {url}',
		legalNotice: 'Mentions légales',
		privacy: 'Politique de confidentialité',
		changeSettings: 'Modifier les réglages',
		unsubscribe: 'Se désabonner',
	},
	welcome: {
		subject: 'Bienvenue sur ManaWG',
		preheader: 'Trois étapes et ta coloc est lancée.',
		title: 'Ton compte est prêt.',
		intro:
			'{named, select, yes {Bonjour {firstName}. } other {}}ManaWG réunit au même endroit les dépenses, le planning ménage, les courses et les événements de toute la coloc.',
		stepCreate: 'Créer une coloc ou en rejoindre une avec une invitation',
		stepInvite: 'Inviter tes colocs',
		stepFirstExpense: 'Ajouter la première dépense',
		button: 'Configurer ta coloc',
		footer: 'Tu reçois cet e-mail parce que tu as créé un compte ManaWG.',
	},
	invitation: {
		subject: '{inviter} t’invite à rejoindre {wgName}',
		title: '{inviter} t’invite à rejoindre {wgName}.',
		eyebrow: 'Invitation',
		preheader:
			'{count, plural, one {# personne est déjà membre.} other {# personnes sont déjà membres.}}',
		captionOne: '{name} est déjà membre.',
		captionMany: '{names} sont déjà membres.',
		captionMore:
			'{count, plural, one {{names} et # autre personne sont déjà membres.} other {{names} et # autres sont déjà membres.}}',
		button: 'Accepter l’invitation',
		footer:
			'Le lien est valable {days, plural, one {# jour} other {# jours}}. {inviter} a saisi ton adresse. Nous ne la conservons pas au-delà de cet e-mail.',
	},
	reminder: {
		subject: '{amount} à {creditor}, encore à régler',
		title: 'Encore à régler à {creditor}.',
		amountLabel: 'Montant à régler',
		age: '{days, plural, =0 {À régler depuis aujourd’hui.} one {À régler depuis un jour.} other {À régler depuis # jours.}}',
		netted:
			'Les éléments les plus récents. Les paiements et les dépenses en sens inverse sont déjà déduits du montant ci-dessus.',
		oneClick:
			'Dès que tu as payé, enregistre le paiement dans l’appli. {creditor} le voit aussitôt.',
		button: 'Ouvrir les dépenses',
		footer:
			'Les rappels d’une même personne arrivent au plus une fois tous les deux jours, et seulement si tu les as activés.',
	},
	secondMember: {
		subject: '{name} a rejoint {wgName}',
		preheader: 'Vous êtes maintenant deux.',
		title: '{name} a rejoint {wgName}.',
		body: 'Vous pouvez désormais gérer ensemble les dépenses, le planning ménage et les courses.',
		button: 'Ouvrir la coloc',
		footer: 'Cet e-mail n’arrive qu’une fois, quand une deuxième personne rejoint ta coloc.',
	},
	soloInvite: {
		subject: 'Personne d’autre pour l’instant dans {wgName}',
		preheader: 'Un lien suffit pour que tes colocs te rejoignent.',
		eyebrow: 'Inviter',
		title: 'Personne d’autre n’a encore rejoint {wgName}.',
		body: 'Partage le lien d’invitation depuis l’appli par WhatsApp, Signal ou e-mail, et chacun note ses propres dépenses.',
		button: 'Inviter des colocs',
		footer: 'Cet e-mail n’arrive qu’une fois, un jour après la création de la coloc.',
	},
	soloInviteFollowUp: {
		subject: '{wgName} attend encore tes colocs',
		preheader: 'Une touche ouvre WhatsApp avec l’invitation prête.',
		title: 'Toujours personne d’autre dans {wgName}.',
		body: 'ManaWG ne fonctionne qu’avec tes colocs\u00a0: les dépenses et le planning ménage demandent au moins deux personnes. Le bouton ouvre WhatsApp avec un message prêt et ton lien d’invitation.',
		link: 'Plutôt Signal ou e-mail\u00a0? Envoie ce lien\u00a0: {url}',
		button: 'Inviter sur WhatsApp',
		openFlat: 'Ouvrir ta coloc',
		footer: 'C’est le deuxième et dernier rappel à propos de cette coloc.',
	},
	accountDeleted: {
		subject: 'Ton compte a été supprimé',
		preheader: 'Ton accès a été supprimé.',
		title: 'Ton compte a été supprimé.',
		removed:
			'Ton accès ainsi que tes abonnements push et calendrier ont été supprimés. Ton nom reste sur les anciennes saisies de ta coloc, pour que les comptes des autres restent justes.',
		thanks: 'Merci pour ce temps passé ensemble. Tu peux créer un nouveau compte à tout moment.',
		footer: 'C’est le dernier e-mail que tu recevras de notre part.',
	},
	moveOut: {
		subject: 'Ton départ\u00a0: {wgName}',
		preheaderOpen: 'Tes soldes à régler au moment du départ.',
		preheaderSettled: 'Tout est réglé.',
		title: 'Tu as quitté {wgName}.',
		intro:
			'Voici ton dernier récapitulatif pour {wgName}. Tes saisies restent dans la coloc, pour que les comptes des autres restent justes.',
		settled: 'Tu n’as aucun solde à régler. Tout est en ordre.',
		row: '{direction, select, owes {À {name}} other {De\u00a0: {name}}}',
		settleUp:
			'Règle les comptes directement avec tes colocs. Un admin de la coloc peut réactiver ton accès si besoin.',
		footer: 'Cet e-mail n’arrive qu’une fois, quand tu quittes une coloc.',
	},
	statement: {
		subject: '{month}\u00a0: le bilan est prêt',
		title: '{month}\u00a0: le bilan est prêt.',
		preheader:
			'{people, plural, one {# personne} other {# personnes}}, {expenses, plural, one {# dépense} other {# dépenses}}, {status, select, settled {tout est réglé} owed {on te doit {amount}} multiple {montants à régler en plusieurs devises} other {tu dois {amount}}}.',
		segmentSettled: 'Tout est réglé',
		segmentOwed: 'On te doit',
		segmentOwes: 'Tu dois',
		openAsOf: 'À régler, au {date}',
		total: 'Total',
		expenses: 'Dépenses',
		share: 'Ta part',
		transferFrom: 'de\u00a0: {name}',
		transferTo: 'à\u00a0: {name}',
		viewStatement: 'Voir le bilan',
		attached: 'Le bilan est joint au format PDF.',
		cadence: 'Une fois par mois, le 1er.',
	},
} satisfies Catalog<typeof de>;
