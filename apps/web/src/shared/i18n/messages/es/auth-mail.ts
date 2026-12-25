import type { Catalog } from '../catalog';
import type de from '../de/auth-mail';

// Texts of the Supabase Auth mails. `i18n:generate` writes them into supabase/templates and the
// Compose files; `{token}`, `{email}` and `{newEmail}` are what Auth fills in.
export default {
	confirmButton: 'Confirmar correo',
	linkHint: 'El enlace es válido durante una hora. Si el botón no funciona:',
	legalNotice: 'Aviso legal',
	privacyPolicy: 'Política de privacidad',
	confirmation: {
		preheaderCode: 'Tu código para crear la cuenta. Válido durante una hora.',
		preheaderLink: 'Un clic y ya puedes iniciar sesión.',
		kicker: 'Crear cuenta',
		title: 'Confirma tu dirección de correo.',
		codeBodyBefore: 'Introduce este código en la app para confirmar que ',
		codeBodyAfter: ' es tuya. Es válido durante una hora y solo funciona una vez.',
		linkBodyBefore: 'Para saber que ',
		linkBodyAfter: ' es tuya. Después podrás iniciar sesión.',
		codeAlternative: 'O introduce este código en la app:',
		footer: '¿No has creado ninguna cuenta? Ignora este correo y no pasará nada.',
		subjectCode: '{token} es tu código para crear la cuenta',
		subject: 'Confirma tu dirección de correo',
	},
	recovery: {
		preheader: 'El enlace es válido durante una hora.',
		kicker: 'Contraseña',
		title: 'Elige una contraseña nueva.',
		body: 'Alguien ha solicitado una contraseña nueva para esta cuenta. Con el enlace puedes elegirla (mínimo 8 caracteres).',
		button: 'Restablecer contraseña',
		footer:
			'¿No lo has solicitado tú? Ignora este correo. Tu contraseña actual sigue siendo válida.',
		subject: 'Elige una contraseña nueva',
	},
	magicLink: {
		preheader: 'Válido durante una hora.',
		kicker: 'Iniciar sesión',
		title: 'Tu código de inicio de sesión.',
		body: 'Introduce este código en la app. Es válido durante una hora y solo funciona una vez.',
		footer: '¿No has sido tú? No compartas el código con nadie. Tu cuenta sigue protegida.',
		subject: '{token} es tu código de inicio de sesión',
	},
	emailChange: {
		preheader: 'Hacen falta los dos enlaces; entonces se aplica la dirección nueva.',
		kicker: 'Cambiar correo',
		title: 'Confirma el cambio de tu dirección de correo.',
		body: 'Tu dirección de ManaWG va a cambiar de {email} a {newEmail}. Por tu seguridad enviamos un enlace a cada dirección; el cambio se aplica cuando se hayan abierto los dos.',
		buttonHint: 'Si el botón no funciona:',
		footer: '¿No has pedido ningún cambio? Ignora este correo y no pasará nada.',
		subject: 'Confirma el cambio de tu dirección de correo',
	},
	passwordChanged: {
		preheader: 'Si has sido tú, no hay nada más que hacer.',
		kicker: 'Seguridad',
		title: 'Tu contraseña se ha cambiado.',
		body: 'Si has sido tú, no hay nada más que hacer. Si no, elige enseguida una contraseña nueva con «¿Has olvidado tu contraseña?» en la página de inicio de sesión.',
		button: 'No he sido yo',
		footer:
			'Los avisos de seguridad los enviamos siempre, aunque te hayas dado de baja de otros correos.',
		subject: 'Tu contraseña se ha cambiado',
	},
} satisfies Catalog<typeof de>;
