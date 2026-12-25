import type { Catalog } from '../catalog';
import type de from '../de/mail';

export default {
	shell: {
		linkFallback: 'Si el botón no funciona: {url}',
		legalNotice: 'Aviso legal',
		privacy: 'Política de privacidad',
		changeSettings: 'Cambiar ajustes',
		unsubscribe: 'Darse de baja',
	},
	welcome: {
		subject: 'Te damos la bienvenida a ManaWG',
		preheader: 'Tres pasos y tu piso estará en marcha.',
		title: 'Tu cuenta está lista.',
		intro:
			'{named, select, yes {Hola {firstName}. } other {}}ManaWG reúne en un solo sitio los gastos, el plan de limpieza, las compras y los eventos de todo el piso.',
		stepCreate: 'Crea un piso o únete con una invitación',
		stepInvite: 'Invita a tus compañeros de piso',
		stepFirstExpense: 'Añade el primer gasto',
		button: 'Configurar tu piso',
		footer: 'Recibes este correo porque has creado una cuenta de ManaWG.',
	},
	invitation: {
		subject: '{inviter} te ha invitado a unirte a {wgName}',
		title: '{inviter} te ha invitado a unirte a {wgName}.',
		eyebrow: 'Invitación',
		preheader:
			'{count, plural, one {Ya hay una persona en el piso.} other {Ya hay # personas en el piso.}}',
		captionOne: '{name} ya es miembro.',
		captionMany: '{names} ya son miembros.',
		captionMore: '{names} y {count} más ya son miembros.',
		button: 'Aceptar invitación',
		footer:
			'El enlace es válido durante {days, plural, one {# día} other {# días}}. {inviter} ha introducido tu dirección. No la guardamos más allá de este correo.',
	},
	reminder: {
		subject: '{amount} para {creditor}, aún pendiente',
		title: 'Aún pendiente con {creditor}.',
		amountLabel: 'Importe pendiente',
		age: '{days, plural, =0 {Pendiente desde hoy.} one {Pendiente desde hace un día.} other {Pendiente desde hace # días.}}',
		netted:
			'Los gastos más recientes. Los pagos y gastos en sentido contrario ya están descontados del importe de arriba.',
		oneClick:
			'En cuanto hayas pagado, registra el pago en la app. {creditor} lo ve allí al instante.',
		button: 'Abrir gastos',
		footer:
			'La misma persona puede enviarte un recordatorio como máximo una vez cada dos días, y solo si los has activado.',
	},
	secondMember: {
		subject: '{name} ya vive contigo en {wgName}',
		preheader: 'Ya sois dos.',
		title: '{name} ya vive contigo en {wgName}.',
		body: 'A partir de ahora podéis llevar juntos los gastos, el plan de limpieza y la compra.',
		button: 'Abrir el piso',
		footer: 'Este correo solo llega una vez, cuando entra la segunda persona en tu piso.',
	},
	soloInvite: {
		subject: 'Aún no hay nadie más en {wgName}',
		preheader: 'Con un enlace, tus compañeros de piso ya están dentro.',
		eyebrow: 'Invitar',
		title: 'Aún no hay nadie más en {wgName}.',
		body: 'Comparte el enlace de invitación desde la app por WhatsApp, Signal o correo, y cada uno apunta sus propios gastos.',
		button: 'Invitar a compañeros de piso',
		footer: 'Este correo solo llega una vez, un día después de crear el piso.',
	},
	soloInviteFollowUp: {
		subject: '{wgName} sigue esperando a tus compañeros de piso',
		preheader: 'Un toque abre WhatsApp con la invitación lista.',
		title: 'Sigues sin nadie más en {wgName}.',
		body: 'ManaWG solo funciona con tus compañeros de piso: los gastos y el plan de limpieza necesitan al menos dos personas. El botón abre WhatsApp con un mensaje listo y tu enlace de invitación.',
		link: '¿Prefieres Signal o correo? Envía este enlace: {url}',
		button: 'Invitar por WhatsApp',
		openFlat: 'Abrir tu piso',
		footer: 'Este es el segundo y último recordatorio sobre este piso.',
	},
	accountDeleted: {
		subject: 'Tu cuenta ha sido eliminada',
		preheader: 'Se ha eliminado tu acceso.',
		title: 'Tu cuenta ha sido eliminada.',
		removed:
			'Se han eliminado tu acceso y tus suscripciones push y de calendario. Tu nombre se mantiene en los registros anteriores de tu piso para que las cuentas de los demás sigan cuadrando.',
		thanks: 'Gracias por el tiempo compartido. Puedes crear una cuenta nueva cuando quieras.',
		footer: 'Este es el último correo que recibirás de nosotros.',
	},
	moveOut: {
		subject: 'Tu salida de {wgName}',
		preheaderOpen: 'Tus saldos abiertos al irte.',
		preheaderSettled: 'Todo saldado.',
		title: 'Te has mudado de {wgName}.',
		intro:
			'Este es tu resumen final de {wgName}. Tus entradas se quedan en el piso para que las cuentas sigan cuadrando para los demás.',
		settled: 'No tienes saldos abiertos. Todo está saldado.',
		row: '{direction, select, owes {A {name}} other {De {name}}}',
		settleUp:
			'Arregla las cuentas directamente con tus compañeros. Un administrador del piso puede reactivar tu acceso si hace falta.',
		footer: 'Este correo llega solo una vez, cuando te mudas de un piso.',
	},
	statement: {
		subject: 'El resumen de {month} está listo',
		title: 'El resumen de {month} está listo.',
		preheader:
			'{people, plural, one {# persona} other {# personas}}, {expenses, plural, one {# gasto} other {# gastos}}, {status, select, settled {todo saldado} owed {te deben {amount}} multiple {importes pendientes en varias monedas} other {debes {amount}}}.',
		segmentSettled: 'Todo saldado',
		segmentOwed: 'Te deben',
		segmentOwes: 'Debes',
		openAsOf: 'Pendiente a fecha de {date}',
		total: 'Total',
		expenses: 'Gastos',
		share: 'Tu parte',
		transferFrom: 'de {name}',
		transferTo: 'a {name}',
		viewStatement: 'Ver resumen',
		attached: 'El resumen va adjunto en PDF.',
		cadence: 'Una vez al mes, el día 1.',
	},
} satisfies Catalog<typeof de>;
