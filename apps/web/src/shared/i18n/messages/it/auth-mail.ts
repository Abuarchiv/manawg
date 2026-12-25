import type { Catalog } from '../catalog';
import type de from '../de/auth-mail';

// Texts of the Supabase Auth mails. `i18n:generate` writes them into supabase/templates and the
// Compose files; `{token}`, `{email}` and `{newEmail}` are what Auth fills in.
export default {
	confirmButton: 'Conferma e-mail',
	linkHint: 'Il link è valido per un’ora. Se il pulsante non funziona:',
	legalNotice: 'Note legali',
	privacyPolicy: 'Informativa sulla privacy',
	confirmation: {
		preheaderCode: 'Il tuo codice per creare l’account. Valido per un’ora.',
		preheaderLink: 'Un clic e puoi accedere.',
		kicker: 'Crea account',
		title: 'Conferma il tuo indirizzo e-mail.',
		codeBodyBefore: 'Inserisci questo codice nell’app per confermare che ',
		codeBodyAfter: ' è il tuo indirizzo. Il codice è valido per un’ora e funziona una sola volta.',
		linkBodyBefore: 'Così sapremo che ',
		linkBodyAfter: ' è il tuo indirizzo. Dopo potrai accedere.',
		codeAlternative: 'In alternativa, inserisci questo codice nell’app:',
		footer: 'Non hai creato nessun account? Ignora questa e-mail e non succederà nulla.',
		subjectCode: '{token} è il tuo codice per creare l’account',
		subject: 'Conferma il tuo indirizzo e-mail',
	},
	recovery: {
		preheader: 'Il link è valido per un’ora.',
		kicker: 'Password',
		title: 'Imposta una nuova password.',
		body: 'È stata richiesta una nuova password per questo account. Usa il link per sceglierla (almeno 8 caratteri).',
		button: 'Reimposta password',
		footer:
			'Non hai fatto tu la richiesta? Ignora questa e-mail. La tua password attuale resta valida.',
		subject: 'Imposta una nuova password',
	},
	magicLink: {
		preheader: 'Valido per un’ora.',
		kicker: 'Accedi',
		title: 'Il tuo codice di accesso.',
		body: 'Inserisci questo codice nell’app. È valido per un’ora e funziona una sola volta.',
		footer:
			'Non hai richiesto tu il codice? Non condividerlo con nessuno. Il tuo account resta protetto.',
		subject: '{token} è il tuo codice di accesso',
	},
	emailChange: {
		preheader: 'Il nuovo indirizzo vale solo dopo aver aperto entrambi i link.',
		kicker: 'Cambia e-mail',
		title: 'Conferma il cambio del tuo indirizzo e-mail.',
		body: 'L’indirizzo e-mail del tuo account ManaWG sta per cambiare da {email} a {newEmail}. Per la tua sicurezza inviamo un link a ciascun indirizzo; la modifica ha effetto solo quando entrambi i link sono stati aperti.',
		buttonHint: 'Se il pulsante non funziona:',
		footer: 'Non hai richiesto nessuna modifica? Ignora questa e-mail e non succederà nulla.',
		subject: 'Conferma il cambio del tuo indirizzo e-mail',
	},
	passwordChanged: {
		preheader: 'Se hai fatto tu la modifica, non devi fare altro.',
		kicker: 'Sicurezza',
		title: 'La tua password è stata cambiata.',
		body: 'Se hai fatto tu la modifica, non devi fare altro. In caso contrario, imposta subito una nuova password con «Hai dimenticato la password?» nella pagina di accesso.',
		button: 'Non ho fatto io la modifica',
		footer:
			'Gli avvisi di sicurezza vengono inviati sempre, anche se hai annullato l’iscrizione ad altre e-mail.',
		subject: 'La tua password è stata cambiata',
	},
} satisfies Catalog<typeof de>;
