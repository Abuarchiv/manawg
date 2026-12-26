import type { Catalog } from '../catalog';
import type de from '../de/offline';
import failure from './offline-failure';

export default {
	failure,
	state: {
		reviewRequired: 'O registo talvez já esteja guardado, mas a tua última alteração não.',
		replayExpired: 'O registo talvez já esteja guardado, confirma na casa.',
		invalidActionTime: 'O registo talvez já esteja guardado, confirma na casa.',
		serverCheck: '{detail}',
		imageMissing: 'A foto já não está neste dispositivo.',
		imageRemoved: 'A respetiva foto já não existe.',
		recurringAdvance: 'A despesa está guardada, a próxima data da despesa fixa ainda não.',
		reauth: 'Inicia sessão e será enviado.',
		idempotency: 'Ainda não resultou, será feita nova tentativa mais tarde.',
	},
	copy: {
		synced:
			'{count, plural, =0 {# alterações enviadas.} one {# alteração enviada.} other {# alterações enviadas.}}',
		remaining:
			'{count, plural, =0 {# alterações ainda em espera.} one {# alteração ainda em espera.} other {# alterações ainda em espera.}}',
		syncedAndRemaining: '{synced} {remaining}',
		syncedOffline:
			'{count, plural, =0 {# alterações enviadas.} one {# alteração enviada.} other {# alterações enviadas.}}',
		replayUnsupported:
			'Este browser não consegue enviar nada a partir daqui. Abre o ManaWG através de https num browser atual.',
		nothingLeft: 'Tudo enviado.',
		nothingSynced: 'Ainda nada foi enviado, continua tudo guardado.',
		syncNotStarted: 'Não resultou, continua tudo guardado.',
	},
	summary: {
		verbatim: '{text}',
		shopping: { title: 'Lista de compras', fallback: 'Novo artigo', itemFallback: 'Artigo' },
		shoppingUpdate: '{bought, select, yes {Riscar {name}} other {Voltar a pôr {name} na lista}}',
		announcement: { title: 'Quadro de avisos', fallback: 'Nova publicação' },
		absence: { title: 'Escala de limpezas', detail: 'Ausência' },
		chore: { title: 'Escala de limpezas', fallback: 'Nova tarefa' },
		choreComplete: { title: 'Escala de limpezas', detail: 'Marcar tarefa como feita' },
		expense: { title: 'Despesas', fallback: 'Nova despesa' },
		expenseUpdate: { title: 'Despesa alterada', fallback: 'Despesa' },
		recurring: { title: 'Despesas fixas', fallback: 'Nova despesa fixa' },
		recurringAdvance: { title: 'Despesas fixas', detail: 'Próxima data' },
	},
	queue: {
		title: 'Não enviado',
		waiting: 'Será enviado quando voltares a ter ligação.',
		meta: '{place}, {time}',
		send: 'Enviar agora',
		edit: 'Editar',
		editLabel: 'Editar: {name}',
		look: 'Ver',
		lookLabel: '{name}: ver na casa',
		withoutPhoto: 'Enviar sem foto',
		withoutPhotoLabel: '{name}: enviar sem foto',
		discard: 'Descartar',
		discardLabel: 'Descartar: {name}',
		discardTitle: 'Descartar o registo?',
		discardBody: '“{name}” não foi enviado e vai perder-se.',
		keep: 'Manter',
		draftExists: 'Há algo por terminar no formulário. Guarda-o ou descarta-o primeiro.',
		storageBlocked: 'O teu browser não permite guardar neste momento.',
	},
} satisfies Catalog<typeof de>;
