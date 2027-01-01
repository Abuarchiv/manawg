import type { Catalog } from '../catalog';
import type de from '../de/auth';

export default {
	sections: {
		signUp: 'Registar com e-mail',
		code: 'Iniciar sessão com um código por e-mail',
		password: 'Iniciar sessão com palavra-passe',
		reset: 'Repor palavra-passe',
	},
	fields: {
		email: 'Endereço de e-mail',
		password: 'Palavra-passe',
		name: 'O teu nome',
		code: 'Código de {length, number} dígitos',
		newPassword: 'Nova palavra-passe',
		confirmPassword: 'Confirmar palavra-passe',
	},
	failure: {
		credentials:
			'O e-mail ou a palavra-passe estão incorretos. Verifica o que escreveste ou repõe a tua palavra-passe.',
		unconfirmed:
			'O teu endereço de e-mail ainda não está confirmado. Abre o link no e-mail de confirmação e depois inicia sessão.',
		rateLimit: 'Demasiadas tentativas. Espera alguns minutos e tenta novamente.',
		network:
			'Sem ligação ao serviço de início de sessão. Verifica a tua ligação e tenta novamente.',
		weakPassword:
			'Escolhe uma palavra-passe mais longa ou diferente que não uses em mais lado nenhum.',
		signIn: 'Não foi possível concluir o início de sessão agora. Tenta novamente.',
		mail: 'Não foi possível enviar o e-mail agora. Tenta novamente.',
	},
	or: 'ou',
	validEmail: 'Introduz um endereço de e-mail válido.',
	mismatch: 'As palavras-passe não coincidem.',
	otherEmail: 'Usar outro endereço de e-mail',
	resendIn: 'Reenviar em {seconds, number} s',
	spamHint: 'Não chegou nada? Vê a pasta de spam.',
	signIn: {
		incomplete:
			'O início de sessão ainda não está concluído. Verifica o teu e-mail e tenta novamente.',
		confirmationResent:
			'Se este endereço estiver a aguardar confirmação, voltámos a enviar o e-mail. Vê também a pasta de spam.',
		forgot: 'Esqueceste-te da palavra-passe?',
		resend: 'Reenviar e-mail de confirmação',
		submit: 'Iniciar sessão',
		password: 'Introduz a tua palavra-passe. Tem pelo menos {min, number} caracteres.',
	},
	code: {
		title: 'Introduz o código',
		invalid: 'Introduz o código de {length, number} dígitos que está no e-mail.',
		wrong: 'O código está errado ou expirou. Pede um novo.',
		rateLimit: 'Demasiadas tentativas. Espera um momento.',
		send: 'Enviar código por e-mail',
		sent: 'Enviado para {email}, caso exista uma conta.',
		resent: 'O código foi enviado novamente.',
		resendIn: 'Reenviar código em {seconds, number} s',
		resend: 'Reenviar código',
		submit: 'Iniciar sessão',
	},
	signUp: {
		name: 'Introduz o teu nome.',
		codeHint: 'Enviamos-te um código por e-mail. Não precisas de palavra-passe.',
		sent: 'Enviado para {email}.',
		submit: 'Continuar',
		confirm: 'Criar conta',
	},
	reset: {
		tooShort: 'A palavra-passe tem de ter pelo menos {min, number} caracteres.',
		saved: 'Palavra-passe guardada.',
		same: 'A nova palavra-passe tem de ser diferente da atual.',
		failed: 'Não foi possível alterar a palavra-passe agora. Pede um novo link.',
		back: 'Voltar ao início de sessão',
		hint: 'Pelo menos {min, number} caracteres.',
		saving: 'A guardar a palavra-passe…',
		save: 'Guardar palavra-passe',
		sendLink: 'Enviar link',
		sent: 'Se {email} pertencer a uma conta, em breve chega lá um link. Usa-o para definires uma nova palavra-passe.',
		resend: 'Voltar a enviar o link',
		newLink: 'Pedir um novo link',
	},
	social: {
		signIn: 'Iniciar sessão com {provider}',
		signUp: 'Registar com {provider}',
		link: 'Associar {provider}',
		pendingSignIn: 'A iniciar sessão com {provider}…',
		pendingLink: 'A associar {provider}…',
		linkFailed: 'Não foi possível associar a conta. Tenta novamente mais tarde.',
		linkTaken: 'Esta conta Google já pertence a outra conta ManaWG.',
		unreachable:
			'O início de sessão não está disponível agora. Verifica a tua ligação e tenta novamente.',
	},
	prompt: { noAccount: 'Ainda não tens conta?', create: 'Criar conta' },
} satisfies Catalog<typeof de>;
