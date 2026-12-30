import type { Catalog } from '../catalog';
import type de from '../de/shopping';

export default {
	errorPage: {
		title: 'La compra no carga ahora mismo',
	},
	page: {
		supplies: {
			title: 'Suministros',
			empty: 'Mira de un vistazo lo que hay en casa',
			full: '{count, plural, one {# cosa} other {# cosas}}',
		},
		title: 'Compras',
		reload: 'Recargar lista',
	},
	load: { list: 'No se ha podido cargar la lista de la compra' },
	trip: {
		action: 'Voy a hacer la compra',
		told: 'Los demás ya lo saben',
		nobody: 'Ahora mismo nadie recibe este aviso. Mejor pregunta a los demás directamente.',
		unsure: 'No es seguro que el aviso haya llegado.',
		offline: 'Para esto necesitas conexión.',
		failed: 'No se pudo enviar. Vuelve a intentarlo en un momento.',
		behind:
			'{self, select, yes {Eres quien más debe: te toca pagar.} other {{name} es quien más debe: le toca pagar.}}',
		ask: 'Preguntar en el chat',
		askDraft: 'Voy a hacer la compra. ¿Necesitáis algo?',
	},
	suggestions: {
		lowStock: 'Se está acabando',
		frequent: 'Se compra a menudo',
		earlier: 'Comprado antes',
		staples: 'Sugerencias',
		quick: { milk: 'Leche', bread: 'Pan', coffee: 'Café', toiletPaper: 'Papel higiénico' },
		addAria: 'Añadir {name}',
		added: '{name} añadido.',
	},
	list: {
		sectionLabel: 'Artículos de la compra',
		showMore: 'Mostrar más ({count, number})',
		bought: '{count, plural, one {# comprado} other {# comprados}}',
		clearBought: 'Quitar todos',
		clearBoughtAria: 'Quitar todos (comprados: {count, number})',
	},
	stage: {
		count: '{count, number}',
		open: '{count, plural, one {artículo pendiente} other {artículos pendientes}}',
		allBought: 'Todo comprado',
		empty: 'La lista está vacía',
		next: '¿Qué falta?',
		byYou: '{count, number} por ti',
	},
	row: {
		checkReopenAria: 'Reabrir {name}',
		checkCompleteAria: 'Marcar {name} como comprado',
		saving: 'Guardando…',
		sentLater: 'Se enviará más tarde',
		addedBy: '{who, select, self {Añadido por ti} other {Añadido por {name}}}',
		boughtBy: '{who, select, self {por ti} other {por {name}}}',
		actionsAria: 'Acciones del artículo: {name}',
	},
	sheet: {
		name: 'Nombre',
		quantity: 'Cantidad (opcional)',
		addedBy: 'Añadido por',
		boughtBy: 'Comprado por',
		you: 'Ti',
		save: 'Guardar',
		saving: 'Guardando…',
		markBought: 'Marcar como comprado',
		reopen: 'Volver a la lista',
		menuAria: 'Más acciones: {name}',
		remove: 'Quitar artículo',
		removeTitle: '¿Eliminar “{name}” definitivamente?',
		removeBody: 'No se puede deshacer.',
		removeConfirm: 'Eliminar definitivamente',
		removing: 'Eliminando…',
		cannotRemove:
			'{known, select, yes {Solo {name} o un admin puede quitarlo.} other {Solo un admin puede quitarlo.}}',
	},
	paste: {
		title: 'Pegar lista',
		confirm: 'Añadir {count, number}',
		asText: 'Pegar como texto',
		skipped: 'Ya en la lista: {names}',
		rest: '{count, plural, one {# artículo más} other {# artículos más}}: después vuelve a pegar la lista.',
		nothingNew: 'Todo esto ya está en la lista.',
	},
	addBar: {
		placeholder: 'Añadir artículo',
		example: 'p. ej. 2 aguacates',
		nameAria: 'Nombre del artículo',
		addAria: 'Añadir artículo',
	},
	receipt: {
		inCart: '{count, number} en la cesta',
		cta: 'Añadir gasto',
		dismiss: 'Ahora no',
		description: 'Compra: {names}',
	},
	skeleton: { loadingAria: 'Cargando la lista de la compra' },
	clearDialog: {
		title: '¿Quitar los artículos comprados?',
		description:
			'{count, plural, one {# artículo comprado se elimina} other {# artículos comprados se eliminan}} de forma permanente para todo el piso compartido. Los pendientes se mantienen.',
		cancel: 'Cancelar',
		confirm: 'Quitar',
	},
	errors: {
		sentence: '{subject}.',
		addSubject: 'No se ha podido guardar el artículo',
		nameInvalid: 'El nombre debe tener entre 1 y {max} caracteres.',
		quantityInvalid: 'La cantidad puede tener como máximo {max} caracteres.',
		statusInvalid: 'El estado no es válido.',
		requestInvalid: 'La solicitud no era válida.',
		insertFailed: 'Revisa la lista de la compra e inténtalo de nuevo.',
		addFallback: 'No se ha podido añadir el artículo. Inténtalo de nuevo en un momento.',
		idInvalid: 'Este artículo de la compra ya no se puede identificar.',
		subjectChecked: 'No se ha podido marcar “{name}” como comprado',
		subjectReopened: 'No se ha podido reabrir “{name}”',
		subjectRemoved: 'No se ha podido quitar “{name}”',
		subjectChanged: 'No se ha podido modificar “{name}”',
		actionFallback: '{subject}. Inténtalo de nuevo en un momento.',
		duplicate: '“{name}” ya está pendiente en la lista.',
		duplicateWithQuantity:
			'“{name}” ya está pendiente en la lista. Toca el artículo para cambiar la cantidad.',
		onList:
			'Ya en la lista: {names}.{amounts, select, yes { Las cantidades nuevas no se han aplicado. Toca un artículo para cambiarlas.} other {}}',
		clearNotAdmin:
			'Solo los admins pueden quitar los artículos comprados para todo el piso compartido.',
		clearSubject: 'No se han podido quitar los artículos comprados',
	},
	toggle: {
		itemGone: 'Este artículo de la compra ya no existe y se ha quitado de tu lista.',
		queueBlocked: 'Este navegador no puede guardar nada sin internet. El cambio no se ha aplicado.',
		statusChanged: 'El estado de la compra ha cambiado. Revisa la lista actualizada.',
		pendingChange:
			'“{name}” tiene un cambio que aún no se ha enviado. Lo encontrarás en los ajustes, en “Datos”.',
		versionMissing: 'El artículo se está actualizando. Revisa la lista e inténtalo de nuevo.',
		keyUnavailable:
			'No se ha podido guardar el estado de la compra de forma fiable. Inténtalo de nuevo.',
	},
	removal: {
		storageBlocked:
			'El navegador bloquea el almacenamiento de esta página. No se ha podido quitar el artículo.',
		notAllowed: 'Solo quien añadió el artículo o un admin del piso puede quitarlo.',
		cleared: 'Artículos comprados quitados.',
	},
	edit: {
		nameEmpty: 'El nombre no puede estar vacío.',
		waitingForSync: 'Este artículo aún no se ha enviado. Podrás editarlo después.',
		versionMissing: 'El artículo se está actualizando. Inténtalo de nuevo en un momento.',
		changed: 'El artículo ha cambiado. Revisa la versión actualizada e inténtalo de nuevo.',
		needsConnection: 'Necesitas conexión para editar.',
	},
	add: {
		keyUnavailable: 'No se ha podido guardar el artículo de forma fiable. Inténtalo de nuevo.',
		retryHint:
			'No se ha podido añadir el artículo. Comprueba si ya está en la lista e inténtalo de nuevo.',
		queueBlocked:
			'Este navegador no puede guardar nada sin internet. Deja el texto como está e inténtalo más tarde.',
		draftCleanupFailedOffline:
			'Guardado, pero no se ha podido quitar el borrador anterior. Lo encontrarás en los ajustes, en “Datos”.',
		draftCleanupFailed: 'Guardado, pero no se ha podido quitar el borrador anterior.',
		queueEditAlreadySent: 'El artículo ya se ha enviado. Revisa la lista.',
		deliveryFailed: 'Guardado. No se han podido enviar todas las notificaciones push.',
		deliveryUnknown: 'Guardado. No se ha podido confirmar el envío de las notificaciones push.',
	},
} satisfies Catalog<typeof de>;
