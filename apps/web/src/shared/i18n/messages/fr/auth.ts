import type { Catalog } from '../catalog';
import type de from '../de/auth';

export default {
	sections: {
		signUp: 'S’inscrire par e-mail',
		code: 'Se connecter avec un code par e-mail',
		password: 'Se connecter avec un mot de passe',
		reset: 'Réinitialiser le mot de passe',
	},
	fields: {
		email: 'Adresse e-mail',
		password: 'Mot de passe',
		name: 'Ton nom',
		code: 'Code à {length, number} chiffres',
		newPassword: 'Nouveau mot de passe',
		confirmPassword: 'Confirmer le mot de passe',
	},
	failure: {
		credentials:
			'L’adresse e-mail ou le mot de passe est incorrect. Vérifie ta saisie ou réinitialise ton mot de passe.',
		unconfirmed:
			'Ton adresse e-mail n’est pas encore confirmée. Ouvre le lien de l’e-mail de confirmation, puis connecte-toi.',
		rateLimit: 'Trop de tentatives. Patiente quelques minutes et réessaie.',
		network: 'Pas de connexion au service d’authentification. Vérifie ta connexion et réessaie.',
		weakPassword:
			'Choisis un mot de passe plus long ou différent, que tu n’utilises nulle part ailleurs.',
		signIn: 'Impossible de te connecter pour le moment. Réessaie.',
		mail: 'Impossible d’envoyer l’e-mail pour le moment. Réessaie.',
	},
	or: 'ou',
	validEmail: 'Saisis une adresse e-mail valide.',
	mismatch: 'Les mots de passe ne correspondent pas.',
	otherEmail: 'Utiliser une autre adresse e-mail',
	resendIn: 'Renvoyer dans {seconds, number} s',
	spamHint: 'Rien reçu\u00a0? Regarde dans les spams.',
	signIn: {
		incomplete: 'La connexion n’est pas terminée. Consulte tes e-mails et réessaie.',
		confirmationResent:
			'Si cette adresse est en attente de confirmation, nous avons renvoyé l’e-mail. Regarde aussi dans les spams.',
		forgot: 'Mot de passe oublié\u00a0?',
		resend: 'Renvoyer l’e-mail de confirmation',
		submit: 'Se connecter',
		password: 'Saisis ton mot de passe. Il compte au moins {min, number} caractères.',
	},
	code: {
		title: 'Saisis le code',
		invalid: 'Saisis le code à {length, number} chiffres reçu par e-mail.',
		wrong: 'Le code est incorrect ou a expiré. Demandes-en un nouveau.',
		rateLimit: 'Trop de tentatives. Patiente un instant.',
		send: 'Envoyer un code par e-mail',
		sent: 'Envoyé à {email}, à condition qu’un compte existe.',
		resent: 'Le code a été renvoyé.',
		resendIn: 'Renvoyer le code dans {seconds, number} s',
		resend: 'Renvoyer le code',
		submit: 'Se connecter',
	},
	signUp: {
		name: 'Saisis ton nom.',
		codeHint: 'Nous t’envoyons un code par e-mail. Pas besoin de mot de passe.',
		sent: 'Envoyé à {email}.',
		submit: 'Continuer',
		confirm: 'Créer un compte',
	},
	reset: {
		tooShort: 'Le mot de passe doit comporter au moins {min, number} caractères.',
		saved: 'Mot de passe enregistré.',
		same: 'Le nouveau mot de passe doit être différent de l’actuel.',
		failed: 'Impossible de changer le mot de passe pour le moment. Demande un nouveau lien.',
		back: 'Retour à la connexion',
		hint: 'Au moins {min, number} caractères.',
		saving: 'Enregistrement du mot de passe…',
		save: 'Enregistrer le mot de passe',
		sendLink: 'Envoyer le lien',
		sent: 'Si un compte correspond à {email}, un lien y arrivera sous peu. Il permet de définir un nouveau mot de passe.',
		resend: 'Renvoyer le lien',
		newLink: 'Demander un nouveau lien',
	},
	social: {
		signIn: 'Se connecter avec {provider}',
		signUp: 'S’inscrire avec {provider}',
		link: 'Associer {provider}',
		pendingSignIn: 'Connexion avec {provider}…',
		pendingLink: 'Association avec {provider}…',
		linkFailed: 'Impossible d’associer le compte. Réessaie plus tard.',
		unreachable: 'La connexion est indisponible pour le moment. Vérifie ta connexion et réessaie.',
	},
	prompt: { noAccount: 'Pas encore de compte\u00a0?', create: 'Créer un compte' },
} satisfies Catalog<typeof de>;
