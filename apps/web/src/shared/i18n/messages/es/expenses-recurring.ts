import type { Catalog } from '../catalog';
import type de from '../de/expenses-recurring';

export default {
	page: {
		title: 'Gastos fijos',
		counter: '{active, number} activos, {total, number} en total',
		perMonth: 'Al mes',
		add: 'Añadir gasto fijo',
		skeletonLabel: 'Cargando gastos fijos',
		loadError: {
			lead: 'No se han podido cargar los gastos fijos',
			retry: 'Recargar gastos fijos',
		},
		boundary: {
			title: 'Los gastos fijos no cargan ahora mismo',
		},
	},
	deleteDialog: {
		title: '¿Eliminar el gasto fijo?',
		description: 'Se eliminará “{description}”. Los gastos ya registrados se mantienen.',
		cancel: 'Cancelar',
		confirm: 'Eliminar',
	},
	notice: {
		created: 'Has añadido {name}',
		updated: 'Has guardado {name}',
		resumed: '{name} sigue activo',
		paused: '{name} en pausa',
		undo: 'Deshacer',
		deleted: 'Has eliminado {name}',
		resumeFailed: 'No se ha podido reanudar {name}',
		pauseFailed: 'No se ha podido pausar {name}',
		deleteFailed: 'No se ha podido eliminar {name}',
		keyUnavailable:
			'No se ha podido guardar la plantilla de gasto fijo de forma fiable. Inténtalo de nuevo.',
	},
	list: {
		next: 'Próximos pagos',
		paused: 'Pausados',
		prorated: 'Los gastos menos frecuentes cuentan arriba con su parte mensual.',
		monthlyPart:
			'{name} cuenta con {amount} al mes.{involved, select, yes { Tu parte es de {own}.} other {}}',
		emptyTitle: 'Aún no hay gastos fijos',
		emptyHint: 'Añade lo que se paga cada mes. ManaWG lo registra como gasto cuando vence.',
		suggestions: 'Sugerencias',
		suggestion: {
			rent: 'Alquiler',
			electricity: 'Luz',
			internet: 'Internet',
			streaming: 'Netflix',
		},
	},
	row: {
		openDetails: 'Abrir detalles:',
		unknownPayer: 'desconocido',
		next: '{payer, select, you {{day}, pagas tú} other {{day}, paga {name}}}',
		status: {
			pausedMovedOut: 'Pausado, alguien se ha mudado',
			paused: 'Pausado',
			notBooked: 'No se está registrando',
			overdue: '{payer}, vencido desde el {date}',
		},
		you: 'Tú',
		interval: '{months, plural, =1 {cada mes} =12 {cada año} other {cada # meses}}',
		ownShare: 'Tu parte {amount}',
		withoutYou: 'Sin ti',
		movedOutPaused:
			'Pausado porque se ha mudado un miembro que comparte estos gastos. Ajusta las partes y reanúdalo.',
		movedOutBlocked:
			'No se está registrando porque se ha mudado un miembro que comparte estos gastos. Ajusta las partes o pausa el gasto.',
		resume: 'Reanudar',
		pause: 'Pausar',
		editLabel: 'Editar {description}',
		notAllowed:
			'Solo quien creó este gasto fijo o un administrador del piso puede modificarlo, pausarlo o eliminarlo.',
	},
	detail: {
		nextBooking: 'Próximo pago',
		perMonth: 'Al mes',
		edit: 'Editar',
		more: 'Más acciones: {description}',
	},
	modal: {
		createTitle: 'Nuevo gasto fijo',
		editTitle: 'Editar gasto fijo',
		discardTitle: '¿Descartar los cambios?',
		discardBody:
			'Los cambios sin guardar de este gasto fijo se perderán al cerrar. No se guarda nada.',
		keepEditing: 'Seguir editando',
		discard: 'Descartar',
	},
	form: {
		description: 'Descripción',
		descriptionPlaceholder: {
			groceries: 'p. ej. Cesta de verdura',
			household: 'p. ej. Limpieza',
			housing: 'p. ej. Alquiler',
			leisure: 'p. ej. Netflix',
			transport: 'p. ej. Coche compartido',
			other: 'p. ej. Seguro',
		},
		amount: 'Importe de cada pago',
		paidBy: 'Pagado por',
		you: 'Tú',
		interval: 'Se repite',
		every: '{months, plural, =1 {Cada mes} =12 {Cada año} other {Cada # meses}}',
		firstDue: 'Primer vencimiento',
		dueEmpty: 'Elige un día',
		nextDue: 'Próximo vencimiento',
		missedBookings:
			'Ese día ya ha pasado. Se {count, plural, one {añade # pago pendiente} other {añaden # pagos pendientes}} y el piso recibe un mensaje.',
		create: 'Añadir gasto fijo',
		save: 'Guardar',
		error: {
			description: 'Escribe una descripción breve.',
			dueMissing: 'Falta la fecha de vencimiento.',
			dueOutOfRange: 'Elige una fecha como mucho un año atrás y como mucho diez años adelante.',
			amountPositive: 'Introduce un importe superior a 0\u00a0€, por ejemplo 12,50.',
			amountDecimals: 'Como máximo dos decimales.',
			amountMax: 'El importe no puede superar 1.000.000\u00a0€.',
			noMembers: 'No hay miembros.',
			invalidShare:
				'Al menos una parte no es válida. Introduce un importe válido o deja el campo vacío.',
			invalidWeight: 'Introduce un número entero del 1 al 9 para al menos una persona.',
			splitsEmpty: 'El reparto está vacío. Introduce al menos un importe.',
		},
	},
	split: {
		legend: 'Reparto',
		open: 'Cambiar el reparto',
		equalSummary: '{count, plural, one {# persona} other {# personas}}',
		modeLabel: 'Reparto de este gasto fijo',
		equal: 'A partes iguales',
		manual: 'Manual',
		shares: 'Partes',
		weightHint: 'Da a cada persona un peso de 1 a 9. Déjalo vacío si no participa.',
		sharePlaceholder: '0,00',
		sumHintNoTotal: 'Las partes deben sumar el importe total.',
		sumHint:
			'Asignado {sum} de {total}, {state, select, match {coincide} short {{amount} sin asignar} other {{amount} de más}}',
	},
	errors: {
		saveCreated: 'No se ha podido añadir el gasto fijo',
		saveUpdated: 'No se ha podido actualizar el gasto fijo',
		action: 'No se ha podido guardar el cambio',
		delete: 'No se ha podido eliminar el gasto fijo',
		actionFallback: '{subject}. Inténtalo de nuevo en un momento.',
		notOwner: 'Solo quien creó este gasto fijo o un administrador del piso puede hacerlo.',
		gone: 'Este gasto fijo ya no existe. Recarga la lista.',
		euroOnly: 'Por ahora los gastos fijos solo se admiten en euros.',
		invalidRequest: 'La solicitud no era válida.',
		memberNotInWg: 'Al menos un miembro ya no está en este piso.',
		paidByMustIncludeCaller:
			'Para cambiar el importe, quien paga o las partes, tienes que ser quien paga o tener una parte superior a 0 €.',
		changedSave:
			'Este gasto fijo se ha registrado como gasto o se ha modificado entretanto. Se ha recargado la lista. Vuelve a editarlo.',
		changedAction:
			'Este gasto fijo se acaba de registrar como gasto o se ha modificado. Se ha recargado la lista. Inténtalo de nuevo.',
		amountInvalid: 'Revisa el importe.',
		descriptionInvalid: 'Escribe una descripción.',
		intervalInvalid: 'Elige una periodicidad válida.',
		dueDateInvalid: 'Revisa el próximo vencimiento.',
		splitsMismatch: 'Los importes no coinciden: las partes deben sumar exactamente el total.',
		idInvalid: 'No se ha podido identificar la entrada.',
		deleteFailed: 'Recarga la lista y comprueba si la entrada todavía existe.',
	},
} satisfies Catalog<typeof de>;
