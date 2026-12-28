import type { Catalog } from '../catalog';
import type de from '../de/offline-failure';

export default {
	noConnection: {
		title: 'Sem ligação',
		detail: 'Será enviado quando voltares a ter ligação.',
	},
	rateLimited: {
		title: 'Espera um momento',
		detail: 'Foi demasiado de uma vez, será feita nova tentativa daqui a pouco.',
	},
	tooLarge: {
		title: 'Demasiado grande',
		detail: 'A foto ou o texto é demasiado grande.',
	},
	accessMissing: {
		title: 'Sem acesso',
		detail: 'Neste momento não tens acesso a esta casa.',
	},
	sessionExpired: {
		title: 'Sessão terminada',
		detail: 'Inicia sessão e será enviado.',
	},
	targetGone: {
		title: 'Já não existe',
		detail: 'Este registo já não existe na casa.',
	},
	serverNotReady: {
		title: 'Inacessível de momento',
		detail: 'O ManaWG está inacessível de momento, será feita nova tentativa daqui a pouco.',
	},
	syncFailed: {
		title: 'Não enviado',
		detail: 'Não resultou, será feita nova tentativa mais tarde.',
	},
	rejected: {
		title: 'Não aceite',
		detail: 'O registo não foi aceite desta forma.',
	},
	maintenance: {
		title: 'Manutenção',
		detail: 'O ManaWG está em manutenção, será enviado depois.',
	},
	memberInvalid: {
		title: 'Já não estás na casa',
		detail: 'Já não estás nesta casa.',
	},
	movedOut: {
		title: 'Saíste da casa',
		detail: 'Consta que saíste desta casa.',
	},
	memberInAction: {
		title: 'Alguém saiu da casa',
		detail: 'Alguém neste registo já não está na casa.',
	},
	flatLinkInvalid: {
		title: 'Link já não é válido',
		detail: 'O link para esta casa já não é válido.',
	},
	templateMissing: {
		title: 'Despesa fixa eliminada',
		detail: 'Esta despesa fixa já não existe.',
	},
	recurringPaused: {
		title: 'Despesa fixa em pausa',
		detail: 'Entretanto, esta despesa fixa foi posta em pausa.',
	},
	shoppingMissing: {
		title: 'Já não está na lista',
		detail: 'Isto já não está na lista de compras.',
	},
	templateChanged: {
		title: 'Despesa fixa alterada',
		detail: 'Entretanto, alguém alterou esta despesa fixa.',
	},
	shoppingChanged: {
		title: 'Artigo alterado',
		detail: 'Entretanto, alguém alterou isto na lista de compras.',
	},
	choreChanged: {
		title: 'Tarefa alterada',
		detail: 'A tarefa já está feita ou agora é a vez de outra pessoa.',
	},
	choreMissing: {
		title: 'Tarefa eliminada',
		detail: 'A tarefa já não está na escala de limpezas.',
	},
	expenseChanged: {
		title: 'Despesa alterada',
		detail: 'Entretanto, alguém alterou a despesa.',
	},
	expenseSettled: {
		title: 'Já acertada',
		detail: 'Uma parte da despesa já está acertada.',
	},
	recurringAdvanced: {
		title: 'Já registada',
		detail: 'Esta despesa fixa já está nas despesas.',
	},
	expenseMissing: {
		title: 'Despesa eliminada',
		detail: 'A despesa já não existe.',
	},
	splitMissing: {
		title: 'Parte eliminada',
		detail: 'A parte já não existe.',
	},
	imageInvalid: {
		title: 'Verifica a foto',
		detail: 'Não é possível carregar a foto.',
	},
	amountInvalid: {
		title: 'Verifica o valor',
		detail: 'O valor não está correto.',
	},
	currencyInvalid: {
		title: 'Verifica a moeda',
		detail: 'Esta moeda não pode ser usada aqui.',
	},
	splitsInvalid: {
		title: 'Verifica a divisão',
		detail: 'A divisão não corresponde ao valor.',
	},
	entryInvalid: {
		title: 'Verifica o registo',
		detail: 'Falta algo no registo ou algo não está correto.',
	},
	kindInvalid: {
		title: 'Verifica a categoria',
		detail: 'O quadro de avisos não tem esta categoria.',
	},
	sourceInvalid: {
		title: 'Verifica o link',
		detail: 'O link na publicação já não é válido.',
	},
	quantityInvalid: {
		title: 'Verifica a quantidade',
		detail: 'A quantidade é demasiado longa.',
	},
	dateInvalid: {
		title: 'Verifica a data',
		detail: 'A data não está correta.',
	},
	absenceOverlaps: {
		title: 'Ausência já registada',
		detail: 'Para essa altura, já consta que esta pessoa está fora.',
	},
	actionInvalid: {
		title: 'Verifica o registo',
		detail: 'O registo não é compatível com a nova versão da app, volta a adicioná-lo.',
	},
	targetInvalid: {
		title: 'Verifica o registo',
		detail: 'O registo correspondente não foi encontrado.',
	},
	statusInvalid: {
		title: 'Verifica o estado',
		detail: 'Não foi possível marcar como feito.',
	},
	intervalInvalid: {
		title: 'Verifica o intervalo',
		detail: 'O intervalo entre as datas não está correto.',
	},
	reasonInvalid: {
		title: 'Verifica o motivo',
		detail: 'O motivo é demasiado longo.',
	},
	choreIncomplete: {
		title: 'Talvez já esteja feita',
		detail: 'A tarefa talvez já esteja marcada, confirma na escala de limpezas.',
	},
	expenseIncomplete: {
		title: 'Talvez já esteja guardada',
		detail: 'A despesa talvez já esteja guardada, confirma nas despesas.',
	},
	saveUnconfirmed: {
		title: 'Talvez já esteja guardado',
		detail: 'O registo talvez já esteja guardado, confirma na casa.',
	},
	removeUnconfirmed: {
		title: 'Talvez já esteja eliminado',
		detail: 'O registo talvez já esteja eliminado, confirma na casa.',
	},
	updateUnconfirmed: {
		title: 'Talvez já esteja alterado',
		detail: 'A alteração talvez já esteja guardada, confirma na casa.',
	},
} satisfies Catalog<typeof de>;
