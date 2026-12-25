import type { Catalog } from '../catalog';
import type de from '../de/auth';

export default {
	sections: {
		signUp: 'Registrati con l’e-mail',
		code: 'Accedi con un codice via e-mail',
		password: 'Accedi con la password',
		reset: 'Reimposta password',
	},
	fields: {
		email: 'Indirizzo e-mail',
		password: 'Password',
		name: 'Il tuo nome',
		code: 'Codice di {length, number} cifre',
		newPassword: 'Nuova password',
		confirmPassword: 'Conferma password',
	},
	failure: {
		credentials:
			'L’indirizzo e-mail o la password non sono corretti. Controlla i dati o reimposta la password.',
		unconfirmed:
			'Il tuo indirizzo e-mail non è ancora confermato. Apri il link nell’e-mail di conferma, poi accedi.',
		rateLimit: 'Troppi tentativi. Aspetta qualche minuto e riprova.',
		network: 'Nessuna connessione al servizio di accesso. Controlla la connessione e riprova.',
		weakPassword: 'Scegli una password più lunga o diversa, che non usi altrove.',
		signIn: 'Impossibile completare l’accesso in questo momento. Riprova.',
		mail: 'Impossibile inviare l’e-mail in questo momento. Riprova.',
	},
	or: 'oppure',
	validEmail: 'Inserisci un indirizzo e-mail valido.',
	mismatch: 'Le password non coincidono.',
	otherEmail: 'Usa un altro indirizzo e-mail',
	resendIn: 'Invia di nuovo tra {seconds, number} s',
	spamHint: 'Non è arrivato nulla? Controlla la cartella spam.',
	signIn: {
		incomplete: 'L’accesso non è ancora completo. Controlla l’e-mail e riprova.',
		confirmationResent:
			'Se questo indirizzo è in attesa di conferma, abbiamo inviato di nuovo l’e-mail. Controlla anche la cartella spam.',
		forgot: 'Hai dimenticato la password?',
		resend: 'Invia di nuovo l’e-mail di conferma',
		submit: 'Accedi',
		password: 'Inserisci la password. Ha almeno {min, number} caratteri.',
	},
	code: {
		title: 'Inserisci il codice',
		invalid: 'Inserisci il codice di {length, number} cifre dell’e-mail.',
		wrong: 'Il codice è sbagliato o scaduto. Richiedine uno nuovo.',
		rateLimit: 'Troppi tentativi. Aspetta un momento.',
		send: 'Invia codice via e-mail',
		sent: 'Inviato a {email}, se esiste un account.',
		resent: 'Il codice è stato inviato di nuovo.',
		resendIn: 'Invia di nuovo il codice tra {seconds, number} s',
		resend: 'Invia di nuovo il codice',
		submit: 'Accedi',
	},
	signUp: {
		name: 'Inserisci il tuo nome.',
		codeHint: 'Ti inviamo un codice via e-mail. Non serve una password.',
		sent: 'Inviato a {email}.',
		submit: 'Continua',
		confirm: 'Crea account',
	},
	reset: {
		tooShort: 'La password deve avere almeno {min, number} caratteri.',
		saved: 'Password salvata.',
		same: 'La nuova password deve essere diversa da quella attuale.',
		failed: 'Impossibile cambiare la password in questo momento. Richiedi un nuovo link.',
		back: 'Torna all’accesso',
		hint: 'Almeno {min, number} caratteri.',
		saving: 'Salvataggio della password…',
		save: 'Salva password',
		sendLink: 'Invia link',
		sent: 'Se {email} appartiene a un account, tra poco arriverà un link. Usalo per impostare una nuova password.',
		resend: 'Invia di nuovo il link',
		newLink: 'Richiedi un nuovo link',
	},
	social: {
		signIn: 'Accedi con {provider}',
		signUp: 'Registrati con {provider}',
		link: 'Collega {provider}',
		pendingSignIn: 'Avvio dell’accesso con {provider}…',
		pendingLink: 'Collegamento di {provider}…',
		linkFailed: 'Impossibile collegare l’account. Riprova più tardi.',
		unreachable:
			'L’accesso non è disponibile in questo momento. Controlla la connessione e riprova.',
	},
	prompt: { noAccount: 'Non hai ancora un account?', create: 'Crea account' },
} satisfies Catalog<typeof de>;
