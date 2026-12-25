import type { Catalog } from '../catalog';
import type de from '../de/auth-mail';

// Texts of the Supabase Auth mails. `i18n:generate` writes them into supabase/templates and the
// Compose files; `{token}`, `{email}` and `{newEmail}` are what Auth fills in.
export default {
	confirmButton: 'Confirmar e-mail',
	linkHint: 'O link é válido durante uma hora. Se o botão não funcionar:',
	legalNotice: 'Aviso legal',
	privacyPolicy: 'Política de privacidade',
	confirmation: {
		preheaderCode: 'O teu código para criar a conta. Válido durante uma hora.',
		preheaderLink: 'Um clique e já podes iniciar sessão.',
		kicker: 'Criar conta',
		title: 'Confirma o teu endereço de e-mail.',
		codeBodyBefore: 'Introduz este código na app para confirmares que ',
		codeBodyAfter: ' te pertence. O código é válido durante uma hora e só funciona uma vez.',
		linkBodyBefore: 'Assim sabemos que ',
		linkBodyAfter: ' te pertence. Depois já podes iniciar sessão.',
		codeAlternative: 'Em alternativa, introduz este código na app:',
		footer: 'Não criaste nenhuma conta? Ignora este e-mail e não acontece nada.',
		subjectCode: '{token} é o teu código para criar a conta',
		subject: 'Confirma o teu endereço de e-mail',
	},
	recovery: {
		preheader: 'O link é válido durante uma hora.',
		kicker: 'Palavra-passe',
		title: 'Define uma nova palavra-passe.',
		body: 'Alguém pediu uma nova palavra-passe para esta conta. Usa o link para a escolheres (pelo menos 8 caracteres).',
		button: 'Repor palavra-passe',
		footer:
			'Não fizeste este pedido? Ignora este e-mail. A tua palavra-passe atual continua válida.',
		subject: 'Define uma nova palavra-passe',
	},
	magicLink: {
		preheader: 'Válido durante uma hora.',
		kicker: 'Iniciar sessão',
		title: 'O teu código de início de sessão.',
		body: 'Introduz este código na app. É válido durante uma hora e só funciona uma vez.',
		footer: 'Não foste tu? Não partilhes o código com ninguém. A tua conta continua protegida.',
		subject: '{token} é o teu código de início de sessão',
	},
	emailChange: {
		preheader: 'É preciso abrir os dois links; só então o novo endereço passa a valer.',
		kicker: 'Alterar e-mail',
		title: 'Confirma a alteração do teu endereço de e-mail.',
		body: 'O teu endereço no ManaWG vai mudar de {email} para {newEmail}. Para tua segurança, enviamos um link para cada endereço; a alteração só é aplicada depois de abertos os dois links.',
		buttonHint: 'Se o botão não funcionar:',
		footer: 'Não pediste nenhuma alteração? Ignora este e-mail e não acontece nada.',
		subject: 'Confirma a alteração do teu endereço de e-mail',
	},
	passwordChanged: {
		preheader: 'Se foste tu, não precisas de fazer mais nada.',
		kicker: 'Segurança',
		title: 'A tua palavra-passe foi alterada.',
		body: 'Se foste tu, não precisas de fazer mais nada. Caso contrário, define já uma nova palavra-passe através de “Esqueceste-te da palavra-passe?” na página de início de sessão.',
		button: 'Não fui eu',
		footer:
			'Os avisos de segurança são sempre enviados, mesmo que tenhas cancelado a subscrição de outros e-mails.',
		subject: 'A tua palavra-passe foi alterada',
	},
} satisfies Catalog<typeof de>;
