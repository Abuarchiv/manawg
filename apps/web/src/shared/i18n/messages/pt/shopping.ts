import type { Catalog } from '../catalog';
import type de from '../de/shopping';

export default {
	errorPage: {
		title: 'Não é possível carregar as compras neste momento',
	},
	page: {
		supplies: {
			title: 'Despensa',
			empty: 'Vê num relance o que há em casa',
			full: '{count, plural, =0 {# artigos} one {# artigo} other {# artigos}}',
		},
		title: 'Compras',
		reload: 'Recarregar lista',
	},
	load: { list: 'Não foi possível carregar a lista de compras' },
	trip: {
		action: 'Vou às compras',
		told: 'Os outros já sabem',
		nobody:
			'Neste momento ninguém recebe a notificação. O melhor é falares diretamente com os outros.',
		unsure: 'Não é certo que a mensagem tenha chegado.',
		offline: 'Precisas de ligação para isto.',
		failed: 'Não foi possível enviar. Tenta novamente daqui a pouco.',
		behind:
			'{self, select, yes {És quem mais deve: é a tua vez de pagar.} other {{name} é quem mais deve: é a sua vez de pagar.}}',
		ask: 'Perguntar no chat',
		askDraft: 'Vou às compras. Precisam de alguma coisa?',
	},
	suggestions: {
		lowStock: 'A acabar',
		frequent: 'Compras frequentes',
		earlier: 'Já comprado antes',
		staples: 'Sugestões',
		quick: { milk: 'Leite', bread: 'Pão', coffee: 'Café', toiletPaper: 'Papel higiénico' },
		addAria: 'Adicionar {name}',
		added: 'Adicionado: {name}.',
	},
	list: {
		sectionLabel: 'Artigos de compras',
		showMore: 'Ver mais ({count, number})',
		bought: '{count, plural, =0 {# comprados} one {# comprado} other {# comprados}}',
		clearBought: 'Remover todos',
		clearBoughtAria: 'Remover todos (comprados: {count, number})',
	},
	stage: {
		count: '{count, number}',
		open: '{count, plural, =0 {artigos por comprar} one {artigo por comprar} other {artigos por comprar}}',
		allBought: 'Está tudo comprado',
		empty: 'A lista está vazia',
		next: 'O que falta mais?',
		byYou:
			'{count, plural, =0 {# comprados por ti} one {# comprado por ti} other {# comprados por ti}}',
	},
	row: {
		checkReopenAria: 'Reabrir {name}',
		checkCompleteAria: 'Marcar como comprado: {name}',
		saving: 'A guardar…',
		sentLater: 'Será enviado mais tarde',
		addedBy: '{who, select, self {Adicionado por ti} other {Adicionado por {name}}}',
		boughtBy: '{who, select, self {por ti} other {por {name}}}',
		actionsAria: 'Ações do artigo: {name}',
	},
	sheet: {
		name: 'Nome',
		quantity: 'Quantidade (opcional)',
		addedBy: 'Adicionado por',
		boughtBy: 'Comprado por',
		you: 'Ti',
		save: 'Guardar',
		saving: 'A guardar…',
		markBought: 'Marcar como comprado',
		reopen: 'Voltar a pôr na lista',
		menuAria: 'Mais ações: {name}',
		remove: 'Remover artigo',
		removeTitle: 'Remover “{name}” de vez?',
		removeBody: 'Não é possível anular esta ação.',
		removeConfirm: 'Remover de vez',
		removing: 'A remover…',
		cannotRemove:
			'{known, select, yes {Só {name} ou um admin podem remover o artigo.} other {Só um admin pode remover o artigo.}}',
	},
	paste: {
		title: 'Colar lista',
		confirm: 'Adicionar {count, number}',
		asText: 'Colar como texto',
		skipped: 'Já na lista: {names}',
		rest: 'Mais {count, plural, =0 {# artigos} one {# artigo} other {# artigos}}: depois cola a lista outra vez.',
		nothingNew: 'Isto já está tudo na lista.',
	},
	addBar: {
		placeholder: 'Adicionar artigo',
		example: 'p. ex. 2 abacates',
		nameAria: 'Nome do artigo',
		addAria: 'Adicionar artigo',
	},
	receipt: {
		inCart: '{count, number} no carrinho',
		cta: 'Adicionar despesa',
		dismiss: 'Agora não',
		description: 'Compras: {names}',
	},
	skeleton: { loadingAria: 'A carregar a lista de compras' },
	clearDialog: {
		title: 'Remover os artigos comprados?',
		description:
			'{count, plural, =0 {# artigos comprados são removidos} one {# artigo comprado é removido} other {# artigos comprados são removidos}} definitivamente para toda a casa. Os artigos por comprar mantêm-se.',
		cancel: 'Cancelar',
		confirm: 'Remover',
	},
	errors: {
		sentence: '{subject}.',
		addSubject: 'Não foi possível guardar o artigo',
		nameInvalid: 'O nome tem de ter entre 1 e {max} caracteres.',
		quantityInvalid: 'A quantidade pode ter no máximo {max} caracteres.',
		statusInvalid: 'O estado não é válido.',
		requestInvalid: 'O pedido não era válido.',
		insertFailed: 'Verifica a lista de compras e tenta novamente.',
		addFallback: 'Não foi possível adicionar o artigo. Tenta novamente daqui a pouco.',
		idInvalid: 'Já não é possível identificar este artigo de compras.',
		subjectChecked: 'Não foi possível marcar “{name}” como comprado',
		subjectReopened: 'Não foi possível reabrir “{name}”',
		subjectRemoved: 'Não foi possível remover “{name}”',
		subjectChanged: 'Não foi possível alterar “{name}”',
		actionFallback: '{subject}. Tenta novamente daqui a pouco.',
		duplicate: '“{name}” já está por comprar na lista.',
		duplicateWithQuantity:
			'“{name}” já está por comprar na lista. Toca no artigo para alterar a quantidade.',
		onList:
			'Já na lista: {names}.{amounts, select, yes { As novas quantidades não foram aplicadas. Toca num artigo para as alterar.} other {}}',
		clearNotAdmin: 'Só os admins podem remover os artigos comprados para toda a casa.',
		clearSubject: 'Não foi possível remover os artigos comprados',
	},
	toggle: {
		itemGone: 'Este artigo de compras já não existe e foi removido da tua lista.',
		queueBlocked:
			'Sem internet, este browser não consegue guardar nada. A alteração não foi feita.',
		statusChanged: 'O estado das compras mudou. Verifica a lista atualizada.',
		pendingChange:
			'“{name}” tem uma alteração que ainda não foi enviada. Podes encontrá-la nas definições, em “Dados”.',
		versionMissing: 'O artigo está a ser atualizado. Verifica a lista e tenta novamente.',
		keyUnavailable:
			'Não foi possível guardar o estado das compras de forma fiável. Tenta novamente.',
	},
	removal: {
		storageBlocked:
			'O browser bloqueia o armazenamento desta página. Não foi possível remover o artigo.',
		notAllowed: 'Só quem adicionou o artigo ou um admin da casa o podem remover.',
		cleared: 'Artigos comprados removidos.',
	},
	edit: {
		nameEmpty: 'O nome não pode estar vazio.',
		waitingForSync: 'Este artigo ainda não foi enviado. Podes editá-lo depois.',
		versionMissing: 'O artigo está a ser atualizado. Tenta novamente daqui a pouco.',
		changed: 'O artigo foi alterado. Verifica a versão atualizada e tenta novamente.',
		needsConnection: 'Precisas de ligação para editar.',
	},
	add: {
		keyUnavailable: 'Não foi possível guardar o artigo de forma fiável. Tenta novamente.',
		retryHint:
			'Não foi possível adicionar o artigo. Verifica se já está na lista e tenta novamente.',
		queueBlocked:
			'Sem internet, este browser não consegue guardar nada. Deixa o texto como está e tenta mais tarde.',
		draftCleanupFailedOffline:
			'Guardado, mas não foi possível remover o rascunho antigo. Podes encontrá-lo nas definições, em “Dados”.',
		draftCleanupFailed: 'Guardado, mas não foi possível remover o rascunho antigo.',
		queueEditAlreadySent: 'O artigo já foi enviado. Verifica a lista.',
		deliveryFailed: 'Guardado. Não foi possível enviar todas as notificações push.',
		deliveryUnknown: 'Guardado. Não foi possível confirmar o envio das notificações push.',
	},
} satisfies Catalog<typeof de>;
