import type { Catalog } from '../catalog';
import type de from '../de/offline-failure';

export default {
	noConnection: {
		title: 'Sin conexión',
		detail: 'Se enviará cuando vuelvas a tener conexión.',
	},
	rateLimited: {
		title: 'Espera un momento',
		detail: 'Ha sido demasiado a la vez, se volverá a intentar en un momento.',
	},
	tooLarge: {
		title: 'Demasiado grande',
		detail: 'La foto o el texto es demasiado grande.',
	},
	accessMissing: {
		title: 'Sin acceso',
		detail: 'Ahora mismo no tienes acceso a este piso.',
	},
	sessionExpired: {
		title: 'Sesión cerrada',
		detail: 'Inicia sesión y se enviará.',
	},
	targetGone: {
		title: 'Ya no está',
		detail: 'Esta entrada ya no existe en el piso.',
	},
	serverNotReady: {
		title: 'No disponible ahora',
		detail: 'ManaWG no está disponible ahora, se volverá a intentar en un momento.',
	},
	syncFailed: {
		title: 'No enviado',
		detail: 'No ha funcionado, se volverá a intentar más tarde.',
	},
	rejected: {
		title: 'No aceptado',
		detail: 'La entrada no se ha aceptado así.',
	},
	maintenance: {
		title: 'Mantenimiento',
		detail: 'ManaWG está en mantenimiento, se enviará después.',
	},
	memberInvalid: {
		title: 'Ya no estás en el piso',
		detail: 'Ya no estás en este piso.',
	},
	movedOut: {
		title: 'Te has ido',
		detail: 'En este piso figuras como que te has ido.',
	},
	memberInAction: {
		title: 'Alguien se ha ido',
		detail: 'Alguien de esta entrada ya no está en el piso.',
	},
	flatLinkInvalid: {
		title: 'Enlace no válido',
		detail: 'El enlace a este piso ya no es válido.',
	},
	templateMissing: {
		title: 'Gasto fijo eliminado',
		detail: 'Este gasto fijo ya no existe.',
	},
	recurringPaused: {
		title: 'Gasto fijo en pausa',
		detail: 'Este gasto fijo está ahora en pausa.',
	},
	shoppingMissing: {
		title: 'Ya no está en la lista',
		detail: 'Esto ya no está en la lista de la compra.',
	},
	templateChanged: {
		title: 'Gasto fijo modificado',
		detail: 'Alguien ha cambiado este gasto fijo mientras tanto.',
	},
	shoppingChanged: {
		title: 'Artículo modificado',
		detail: 'Alguien ha cambiado esto en la lista de la compra mientras tanto.',
	},
	choreChanged: {
		title: 'Tarea modificada',
		detail: 'La tarea ya está hecha o le toca a otra persona.',
	},
	choreMissing: {
		title: 'Tarea eliminada',
		detail: 'La tarea ya no está en el plan de limpieza.',
	},
	expenseChanged: {
		title: 'Gasto modificado',
		detail: 'Alguien ha cambiado el gasto mientras tanto.',
	},
	expenseSettled: {
		title: 'Ya saldado',
		detail: 'Una parte del gasto ya está saldada.',
	},
	recurringAdvanced: {
		title: 'Ya registrado',
		detail: 'Este gasto fijo ya está en los gastos.',
	},
	expenseMissing: {
		title: 'Gasto eliminado',
		detail: 'El gasto ya no existe.',
	},
	splitMissing: {
		title: 'Parte eliminada',
		detail: 'La parte ya no existe.',
	},
	imageInvalid: {
		title: 'Revisa la foto',
		detail: 'La foto no se puede subir.',
	},
	amountInvalid: {
		title: 'Revisa el importe',
		detail: 'El importe no es correcto.',
	},
	currencyInvalid: {
		title: 'Revisa la moneda',
		detail: 'Los gastos solo funcionan en euros.',
	},
	splitsInvalid: {
		title: 'Revisa el reparto',
		detail: 'El reparto no coincide con el importe.',
	},
	entryInvalid: {
		title: 'Revisa la entrada',
		detail: 'Falta algo en la entrada o algo no es correcto.',
	},
	kindInvalid: {
		title: 'Revisa la categoría',
		detail: 'El tablón no tiene esta categoría.',
	},
	sourceInvalid: {
		title: 'Revisa el enlace',
		detail: 'El enlace de la publicación ya no es válido.',
	},
	quantityInvalid: {
		title: 'Revisa la cantidad',
		detail: 'La cantidad es demasiado larga.',
	},
	dateInvalid: {
		title: 'Revisa la fecha',
		detail: 'La fecha no es correcta.',
	},
	absenceOverlaps: {
		title: 'Ya está fuera',
		detail: 'En esas fechas la persona ya figura como ausente.',
	},
	actionInvalid: {
		title: 'Revisa la entrada',
		detail: 'La entrada no encaja con la nueva versión de la app, añádela otra vez.',
	},
	targetInvalid: {
		title: 'Revisa la entrada',
		detail: 'No se ha encontrado la entrada correspondiente.',
	},
	statusInvalid: {
		title: 'Revisa el estado',
		detail: 'No se ha podido marcar.',
	},
	intervalInvalid: {
		title: 'Revisa el intervalo',
		detail: 'El tiempo entre las fechas no es correcto.',
	},
	reasonInvalid: {
		title: 'Revisa el motivo',
		detail: 'El motivo es demasiado largo.',
	},
	choreIncomplete: {
		title: 'Quizá ya está hecha',
		detail: 'Quizá la tarea ya está marcada, míralo en el plan de limpieza.',
	},
	expenseIncomplete: {
		title: 'Quizá ya está guardado',
		detail: 'Quizá el gasto ya está guardado, míralo en los gastos.',
	},
	saveUnconfirmed: {
		title: 'Quizá ya está guardada',
		detail: 'Quizá la entrada ya está guardada, míralo en el piso.',
	},
	removeUnconfirmed: {
		title: 'Quizá ya está eliminada',
		detail: 'Quizá la entrada ya está eliminada, míralo en el piso.',
	},
	updateUnconfirmed: {
		title: 'Quizá ya está cambiada',
		detail: 'Quizá el cambio ya está guardado, míralo en el piso.',
	},
} satisfies Catalog<typeof de>;
