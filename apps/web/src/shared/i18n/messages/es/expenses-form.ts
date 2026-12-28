import type { Catalog } from '../catalog';
import type de from '../de/expenses-form';

export default {
	title: {
		editTemplate: 'Editar gasto fijo',
		editQueuedTemplate: 'Editar gasto fijo en cola',
		editQueuedExpense: 'Editar gasto en cola',
		edit: 'Editar gasto',
		add: 'Nuevo gasto',
	},
	submit: {
		saveTemplate: 'Guardar gasto fijo',
		saveTemplateAria: 'Guardar gasto fijo',
		saveAsExpense: 'Guardar como gasto',
		save: 'Guardar gasto',
		saveAria: 'Guardar gasto',
	},
	fields: {
		description: 'Descripción',
		descriptionPlaceholder: 'p. ej. Compra',
		amount: 'Importe',
		category: 'Categoría',
		date: 'Fecha',
		paidBy: 'Pagado por',
		yourShare: 'Tu parte',
		dateMissing: 'Elige una fecha',
		you: 'Tú',
		payerYou: '{name} (tú)',
		payerLocked: 'No se puede cambiar después.',
	},
	actions: {
		loadServer: 'Cargar la versión del servidor',
		keepDraft: 'Conservar mi borrador',
	},
	draft: {
		replaceTitle: '¿Descartar el borrador?',
		replaceBody:
			'Lo que no has guardado se sustituirá por “{description}”. Los gastos ya guardados se mantienen.',
		replaceKeep: 'Conservar borrador',
		replaceDiscard: 'Descartar borrador',
		closeTitle: '¿Guardar lo escrito?',
		closeBody: 'Puedes seguir más tarde.',
		closeContinue: 'Volver al gasto',
		closeDiscard: 'Descartar',
		closeKeep: 'Guardar para después',
		existingKept: 'Se conserva tu borrador existente.',
		replaceWith: 'Descartar el borrador y usar “{description}”',
		kept: 'Borrador, aún sin guardar',
		clear: 'Vaciar',
		notSynced: 'Aún sin sincronizar. El cambio se enviará cuando tengas conexión.',
	},
	split: {
		alone: 'Todavía no hay nadie más. El gasto cuenta solo para ti y puedes cambiarlo más tarde.',
		toggleAria: 'Reparto',
		equal: 'A partes iguales',
		equalAria: 'Reparto: a partes iguales',
		manual: 'Manual',
		manualAria: 'Reparto: manual',
		shares: 'Partes',
		sharesAria: 'Reparto: por partes',
		weightAria: '{self, select, yes {Tú, tu peso} other {Peso de {name}}}, de 1 a 9',
		weightHint: 'Da a cada persona un peso de 1 a 9. Déjalo vacío si no participa.',
		lockedHint: 'Las partes de quienes se fueron no cambian. El resto lo reparten los demás.',
		movedOut: '(se ha ido)',
		shareAria:
			'{self, select, yes {Tú, tu parte} other {Parte de {name}}} en {currency, select, EUR {euros} other {{currency}}}',
		shareAriaMovedOut:
			'Parte de {name} en {currency, select, EUR {euros} other {{currency}}}, se ha ido del piso. La parte no cambia.',
		zeroHint: 'Déjalo vacío o escribe {zero} si no tiene parte.',
		settledShareLocked:
			'La parte de {name} ({previous}) ya está pagada{removed, select, yes {} other { y pasaría a {next}}}. Quita primero la marca junto a {name} en el gasto.',
		participantsAria: 'Personas implicadas',
		distribute: 'Repartir el resto',
	},
	extras: {
		addReceipt: 'Añadir',
		attached: 'Adjunto',
		receipt: 'Ticket',
		repeat: 'Repetir',
		never: 'Nunca',
		repeatHint: 'Se vuelve a registrar solo el {date} y queda en Gastos fijos.',
		readReceipt: 'Leer el importe del ticket',
		readingReceipt: 'Leyendo el ticket …',
		receiptFound: 'Detectado: {details}',
		receiptApply: 'Usar',
		receiptNothing: 'No se ha encontrado ningún importe en el ticket.',
		receiptMatches: 'El importe ya coincide.',
	},
	duplicate: {
		hint: '¿Ya está anotado? {day}, pagado por {name}: «{title}»',
	},
	blocked: {
		settledShare: 'La parte de {name} ya está pagada.',
		amount: 'El importe aún no es correcto.',
		open: 'Faltan {amount}',
		tooMuch: 'Sobran {amount}',
		ownShare: 'Sin una parte tuya, solo {payer} puede anotarlo.',
		uploading: 'El ticket aún se está subiendo.',
	},
	intervals: {
		monthly: 'mensual',
		quarterly: 'trimestral',
		halfYearly: 'cada seis meses',
		yearly: 'anual',
		everyMonths: 'cada {count} meses',
	},
	validation: {
		description: 'Escribe una descripción breve.',
		date: 'Elige una fecha que no sea futura.',
		amountDecimals:
			'{digits, plural, =0 {Introduce el importe sin decimales.} one {Como máximo # decimal.} other {Como máximo # decimales.}}',
		amountTooLarge: 'El importe puede ser como máximo {max}.',
		amountInvalid: 'Introduce un importe superior a {zero}, p. ej. {example}.',
	},
	notices: {
		receiptUploadFailed: 'No se pudo subir el ticket. Inténtalo de nuevo o quítalo.',
		draftBroken:
			'Este borrador ya no se puede asociar a su gasto. Abre de nuevo el gasto original o descarta el borrador.',
		draftBrokenKept:
			'Este borrador ya no se puede asociar a su gasto. Tus datos se conservan; abre de nuevo el gasto original o descarta el borrador.',
		reloadFailed: 'No se pudo recargar la lista. Inténtalo de nuevo en un momento.',
		conflict:
			'Este gasto ha cambiado mientras tanto. Recarga la lista y decide qué versión es la correcta.',
		templateUnavailable:
			'Este gasto fijo no está disponible ahora. Actualiza la página e inténtalo de nuevo.',
		saved: 'Gasto guardado.',
		updated: 'Gasto actualizado.',
		savedLent:
			'{count, plural, one {Guardado. Has adelantado {amount} por {name}.} other {Guardado. Has adelantado {amount} por {count} personas.}}',
		savedOwe: 'Guardado. Tu parte: {amount}.',
		savedOwn: 'Guardado. Solo para ti, nada que repartir.',
		noMoneyMoved: 'Los pagos se hacen fuera de la app.',
		repeatSaved: 'Ya está también en Gastos fijos.',
		repeatFailed: 'El gasto está guardado, pero no en Gastos fijos. Vuelve a añadirlo allí.',
		keyUnavailableExpense: 'No se pudo enviar el gasto de forma fiable. Inténtalo de nuevo.',
		keyUnavailableRecurring: 'No se pudo enviar el gasto fijo de forma fiable. Inténtalo de nuevo.',
		keyUnavailableTemplate: 'No se pudo guardar el gasto fijo de forma fiable. Inténtalo de nuevo.',
		recurringQueued:
			'Gasto en cola sin conexión. El gasto fijo no cambia hasta que vuelvas a tener conexión.',
		recurringQueueBlocked:
			'El almacenamiento sin conexión está bloqueado. No se pudo poner el gasto fijo en cola y se deshizo.',
		recurringBooked: 'Gasto fijo registrado.',
		templateSavedOffline: 'El gasto fijo está esperando conexión.',
		templateGoneRemoved: 'Este gasto fijo ya no existe.',
		templateUpdated: 'Gasto fijo actualizado.',
		templateSaved: 'Gasto fijo guardado.',
		queueBlockedDraft:
			'El almacenamiento sin conexión está bloqueado. Deja abierto el borrador e inténtalo más tarde.',
		offlineDraftCleanupFailed:
			'Guardado sin conexión, pero no se pudo quitar el borrador antiguo. Revisa la cola sin conexión.',
		draftCleanupFailed: 'Guardado, pero no se pudo quitar el borrador antiguo sin conexión.',
		queueEditAlreadySent: 'La entrada ya se ha enviado. Revisa la lista.',
	},
	errors: {
		withPeriod: '{subject}.',
		invalidRequest: 'La solicitud no era válida.',
		splitSumMismatch: 'Los importes no cuadran. Las partes deben sumar exactamente el total.',
		paidByMustIncludeCaller:
			'Si añades un gasto en nombre de otra persona, tu propia parte debe ser superior a cero.',
		notTemplateOwner:
			'Solo quien creó este gasto fijo o un admin del piso puede cambiarlo o eliminarlo.',
		recurringNotFound: 'Este gasto fijo ya no existe. Recarga los gastos.',
		editedExpenseDeleted:
			'El gasto original se eliminó. Tus cambios sin guardar siguen en el borrador; puedes copiarlos o descartar el borrador.',
		save: {
			subject: 'No se pudo guardar el gasto',
			amountInvalid: 'El importe no es válido.',
			descriptionInvalid: 'La descripción debe tener entre 1 y {max} caracteres.',
			currencyInvalid: 'La moneda no es válida.',
			imageInvalid: 'El adjunto no es válido.',
			imageRemoved: 'Se quitó el adjunto. Súbelo de nuevo.',
			expectedUpdatedAtInvalid: 'Recarga la lista e inténtalo de nuevo.',
			occurredAtInvalid: 'Revisa la fecha del gasto.',
			splitsDuplicateDebtor:
				'El reparto incluye a una persona dos veces. Cada persona solo puede aparecer una vez.',
			notPayer: 'Solo quien pagó puede editar este gasto.',
			hasSettledShares:
				'Una parte ya está pagada, así que el importe y el reparto no cambian; aún puedes cambiar la descripción, la fecha y la categoría.',
			recurringPaused: 'Este gasto fijo está en pausa. Reanúdalo en Gastos fijos.',
			recurringAdvanced:
				'Este gasto fijo ya se registró para este vencimiento. Recarga los gastos y revisa la lista.',
			recurringChanged:
				'Este gasto fijo ha cambiado mientras tanto. Se ha recargado la lista: revisa el importe y el reparto y vuelve a registrarlo.',
			memberNotInWg: 'Al menos un miembro ya no está en este piso.',
			insertFailed: 'Revisa la lista de gastos e inténtalo de nuevo.',
			splitInsertFailed:
				'No se pudo guardar el gasto por completo: recarga los gastos y revisa el reparto.',
			fetchFailed: 'Puede que el gasto se haya guardado: recarga los gastos y revisa la entrada.',
		},
		template: {
			subject: 'No se pudo guardar el gasto fijo',
			memberNotInWg: 'Al menos un miembro de este gasto fijo ya no está en este piso.',
			insertFailed: 'Revisa la lista e inténtalo de nuevo.',
			updateFailed: 'No se pudo actualizar el gasto fijo: recarga los gastos y revísalo.',
			amountInvalid: 'Revisa el importe.',
			descriptionInvalid: 'Escribe una descripción.',
			intervalInvalid: 'Elige un intervalo válido.',
			dueDateInvalid: 'Revisa el próximo vencimiento.',
			changed:
				'Este gasto fijo acaba de usarse o modificarse. Recarga los gastos y vuelve a editarlo.',
		},
		templateDelete: {
			subject: 'No se pudo eliminar el gasto fijo',
			idInvalid: 'No se pudo identificar este gasto fijo.',
			deleteFailed: 'Recarga los gastos y comprueba si todavía existe.',
		},
		advance: {
			alreadyAdvanced:
				'El gasto se registró, pero el gasto fijo ya había pasado al siguiente vencimiento. Comprueba si se registró dos veces.',
			updateFailed:
				'El gasto se registró, pero no se pudo pasar el gasto fijo al siguiente vencimiento. Recarga los gastos y revisa el próximo vencimiento.',
			generic:
				'El gasto se registró, pero no se pudo pasar el gasto fijo al siguiente vencimiento. Vuelve a revisarlo más tarde.',
		},
		split: {
			invalidShare:
				'Al menos una parte no es válida. Introduce un importe válido o deja el campo vacío.',
			invalidWeight: 'Introduce un número entero del 1 al 9 para al menos una persona.',
			empty: 'Introduce al menos un importe.',
			noMembers: 'Elige al menos una persona implicada.',
		},
	},
} satisfies Catalog<typeof de>;
