import type { Catalog } from '../catalog';
import type de from '../de/auth-mail';

// Texts of the Supabase Auth mails. `i18n:generate` writes them into supabase/templates and the
// Compose files; `{token}`, `{email}` and `{newEmail}` are what Auth fills in.
export default {
	confirmButton: 'Confirmer l’adresse',
	linkHint: 'Le lien est valable une heure. Si le bouton ne fonctionne pas\u00a0:',
	legalNotice: 'Mentions légales',
	privacyPolicy: 'Politique de confidentialité',
	confirmation: {
		preheaderCode: 'Ton code pour créer ton compte. Valable une heure.',
		preheaderLink: 'Un clic, et tu peux te connecter.',
		kicker: 'Créer un compte',
		title: 'Confirme ton adresse e-mail.',
		codeBodyBefore: 'Saisis ce code dans l’appli pour confirmer que l’adresse ',
		codeBodyAfter:
			' est bien la tienne. Ce code est valable une heure et ne fonctionne qu’une fois.',
		linkBodyBefore: 'Il nous faut vérifier que l’adresse ',
		linkBodyAfter: ' est bien la tienne. Ensuite, tu pourras te connecter.',
		codeAlternative: 'Ou saisis plutôt ce code dans l’appli\u00a0:',
		footer: 'Tu n’as pas créé de compte\u00a0? Ignore cet e-mail et il ne se passera rien.',
		subjectCode: '{token} est ton code pour créer ton compte',
		subject: 'Confirme ton adresse e-mail',
	},
	recovery: {
		preheader: 'Le lien est valable une heure.',
		kicker: 'Mot de passe',
		title: 'Définis un nouveau mot de passe.',
		body: 'Quelqu’un a demandé un nouveau mot de passe pour ce compte. Utilise le lien pour choisir ton nouveau mot de passe (au moins 8 caractères).',
		button: 'Réinitialiser le mot de passe',
		footer: 'Tu n’as rien demandé\u00a0? Ignore cet e-mail. Ton mot de passe actuel reste valable.',
		subject: 'Définis un nouveau mot de passe',
	},
	magicLink: {
		preheader: 'Valable une heure.',
		kicker: 'Connexion',
		title: 'Ton code de connexion.',
		body: 'Saisis ce code dans l’appli. Il est valable une heure et ne fonctionne qu’une fois.',
		footer: 'Ce n’était pas toi\u00a0? Ne communique ce code à personne. Ton compte reste protégé.',
		subject: '{token} est ton code de connexion',
	},
	emailChange: {
		preheader: 'Les deux liens sont nécessaires pour que la nouvelle adresse s’applique.',
		kicker: 'Changement d’adresse',
		title: 'Confirme le changement de ton adresse e-mail.',
		body: 'Ton adresse ManaWG va passer de {email} à {newEmail}. Pour ta sécurité, nous envoyons un lien à chacune des deux adresses\u00a0; le changement s’applique une fois les deux liens ouverts.',
		buttonHint: 'Si le bouton ne fonctionne pas\u00a0:',
		footer: 'Tu n’as demandé aucun changement\u00a0? Ignore cet e-mail et il ne se passera rien.',
		subject: 'Confirme le changement de ton adresse e-mail',
	},
	passwordChanged: {
		preheader: 'Si c’était toi, tu n’as rien d’autre à faire.',
		kicker: 'Sécurité',
		title: 'Ton mot de passe a été modifié.',
		body: 'Si c’était toi, tu n’as rien d’autre à faire. Sinon, définis tout de suite un nouveau mot de passe avec «\u00a0Mot de passe oublié\u00a0?\u00a0» sur la page de connexion.',
		button: 'Ce n’était pas moi',
		footer:
			'Nous envoyons toujours les avis de sécurité, même si tu as choisi de ne plus recevoir les autres e-mails.',
		subject: 'Ton mot de passe a été modifié',
	},
} satisfies Catalog<typeof de>;
