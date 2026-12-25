import type { Catalog } from '../catalog';
import type de from '../de/offline';
import failure from './offline-failure';

export default {
	failure,
	state: {
		reviewRequired: 'Quizá la entrada ya está guardada, pero tu último cambio no.',
		replayExpired: 'Quizá la entrada ya está guardada, míralo en el piso.',
		invalidActionTime: 'Quizá la entrada ya está guardada, míralo en el piso.',
		serverCheck: '{detail}',
		imageMissing: 'La foto ya no está en este dispositivo.',
		imageRemoved: 'La foto ya no existe.',
		recurringAdvance: 'El gasto está guardado, la próxima fecha del gasto fijo todavía no.',
		reauth: 'Inicia sesión y se enviará.',
		idempotency: 'Todavía no ha funcionado, se volverá a intentar más tarde.',
	},
	copy: {
		synced: '{count, plural, one {# cambio enviado.} other {# cambios enviados.}}',
		remaining:
			'{count, plural, one {# cambio sigue en espera.} other {# cambios siguen en espera.}}',
		syncedAndRemaining: '{synced} {remaining}',
		syncedOffline: '{count, plural, one {# cambio enviado.} other {# cambios enviados.}}',
		replayUnsupported:
			'Este navegador no puede enviar nada desde aquí. Abre ManaWG por https en un navegador actual.',
		nothingLeft: 'Todo enviado.',
		nothingSynced: 'Todavía no se ha enviado nada, todo sigue guardado.',
		syncNotStarted: 'No ha funcionado, todo sigue guardado.',
	},
	summary: {
		verbatim: '{text}',
		shopping: {
			title: 'Lista de la compra',
			fallback: 'Artículo nuevo',
			itemFallback: 'Artículo',
		},
		shoppingUpdate:
			'{bought, select, yes {Marcar {name}} other {Volver a poner {name} en la lista}}',
		announcement: { title: 'Tablón', fallback: 'Publicación nueva' },
		absence: { title: 'Plan de limpieza', detail: 'Ausencia' },
		chore: { title: 'Plan de limpieza', fallback: 'Tarea nueva' },
		choreComplete: { title: 'Plan de limpieza', detail: 'Marcar tarea' },
		expense: { title: 'Gastos', fallback: 'Gasto nuevo' },
		expenseUpdate: { title: 'Gasto modificado', fallback: 'Gasto' },
		recurring: { title: 'Gastos fijos', fallback: 'Gasto fijo nuevo' },
		recurringAdvance: { title: 'Gastos fijos', detail: 'Próxima fecha' },
	},
	queue: {
		title: 'No enviado',
		waiting: 'Se enviará cuando vuelvas a tener conexión.',
		meta: '{place}, {time}',
		send: 'Enviar ahora',
		edit: 'Editar',
		editLabel: 'Editar: {name}',
		look: 'Ver',
		lookLabel: '{name}: ver en el piso',
		withoutPhoto: 'Enviar sin foto',
		withoutPhotoLabel: '{name}: enviar sin foto',
		discard: 'Descartar',
		discardLabel: 'Descartar: {name}',
		discardTitle: '¿Descartar la entrada?',
		discardBody: '“{name}” no se ha enviado y se perderá.',
		keep: 'Conservar',
		draftExists: 'En el formulario hay algo sin terminar. Guárdalo o descártalo primero.',
		storageBlocked: 'Tu navegador no permite guardar ahora mismo.',
	},
} satisfies Catalog<typeof de>;
