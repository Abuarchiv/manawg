import type { Catalog } from '../catalog';
import type de from '../de/expenses-recurring';

export default {
	page: {
		title: 'Despesas fixas',
		counter: '{active, number} ativas, {total, number} no total',
		perMonth: 'Por mês',
		add: 'Adicionar despesa fixa',
		skeletonLabel: 'A carregar despesas fixas',
		loadError: {
			lead: 'Não foi possível carregar as despesas fixas',
			retry: 'Recarregar despesas fixas',
		},
		boundary: {
			title: 'Não é possível carregar as despesas fixas neste momento',
		},
	},
	deleteDialog: {
		title: 'Eliminar a despesa fixa?',
		description: '“{description}” será eliminada. As despesas já registadas mantêm-se.',
		cancel: 'Cancelar',
		confirm: 'Eliminar',
	},
	notice: {
		created: '{name}: adicionada',
		updated: '{name}: guardada',
		resumed: '{name}: retomada',
		paused: '{name}: em pausa',
		undo: 'Anular',
		deleted: '{name}: eliminada',
		resumeFailed: 'Não foi possível retomar {name}',
		pauseFailed: 'Não foi possível pôr {name} em pausa',
		deleteFailed: 'Não foi possível eliminar {name}',
		keyUnavailable:
			'Não foi possível guardar o modelo da despesa fixa com segurança. Tenta novamente.',
	},
	list: {
		next: 'Próximos pagamentos',
		paused: 'Em pausa',
		prorated: 'Os custos menos frequentes contam acima com a respetiva parte mensal.',
		monthlyPart:
			'{name} conta com {amount} por mês.{involved, select, yes { A tua parte é de {own}.} other {}}',
		emptyTitle: 'Ainda não há despesas fixas',
		emptyHint:
			'Adiciona o que se paga todos os meses. O ManaWG regista-o como despesa quando vence.',
		suggestions: 'Sugestões',
		suggestion: {
			rent: 'Renda',
			electricity: 'Luz',
			internet: 'Internet',
			streaming: 'Netflix',
		},
	},
	row: {
		openDetails: 'Abrir detalhes:',
		unknownPayer: 'desconhecido',
		next: '{payer, select, you {{day}, pagas tu} other {{day}, paga {name}}}',
		status: {
			pausedMovedOut: 'Em pausa, alguém saiu de casa',
			paused: 'Em pausa',
			notBooked: 'Não está a ser registada',
			overdue: '{payer}, em atraso desde {date}',
		},
		you: 'Tu',
		interval: '{months, plural, =1 {todos os meses} =12 {todos os anos} other {a cada # meses}}',
		ownShare: 'A tua parte {amount}',
		withoutYou: 'Sem ti',
		movedOutPaused:
			'Em pausa porque saiu de casa um membro que partilha estes custos. Ajusta as partes e depois retoma a despesa.',
		movedOutBlocked:
			'Não está a ser registada porque saiu de casa um membro que partilha estes custos. Ajusta as partes ou põe a despesa em pausa.',
		resume: 'Retomar',
		pause: 'Pausar',
		editLabel: 'Editar {description}',
		notAllowed:
			'Só quem criou esta despesa fixa ou um admin da casa a pode alterar, pausar ou eliminar.',
	},
	detail: {
		nextBooking: 'Próximo pagamento',
		perMonth: 'Por mês',
		edit: 'Editar',
		more: 'Mais ações: {description}',
	},
	modal: {
		createTitle: 'Nova despesa fixa',
		editTitle: 'Editar despesa fixa',
		discardTitle: 'Descartar as alterações?',
		discardBody:
			'As alterações por guardar nesta despesa fixa perdem-se ao fechar. Nada é guardado.',
		keepEditing: 'Continuar a editar',
		discard: 'Descartar',
	},
	form: {
		description: 'Descrição',
		descriptionPlaceholder: {
			groceries: 'p. ex. Cabaz de legumes',
			household: 'p. ex. Limpeza',
			housing: 'p. ex. Renda',
			leisure: 'p. ex. Netflix',
			transport: 'p. ex. Carro partilhado',
			other: 'p. ex. Seguro',
		},
		amount: 'Valor de cada pagamento',
		paidBy: 'Pago por',
		you: 'Tu',
		interval: 'Repetição',
		every: '{months, plural, =1 {Todos os meses} =12 {Todos os anos} other {A cada # meses}}',
		firstDue: 'Primeiro vencimento',
		dueEmpty: 'Escolhe um dia',
		nextDue: 'Próximo vencimento',
		missedBookings:
			'Este dia já passou. {count, plural, one {Será adicionado # pagamento em falta} other {Serão adicionados # pagamentos em falta}} e a casa recebe uma mensagem.',
		create: 'Adicionar despesa fixa',
		save: 'Guardar',
		error: {
			description: 'Escreve uma descrição curta.',
			dueMissing: 'Falta a data de vencimento.',
			dueOutOfRange: 'Escolhe uma data até um ano atrás e até dez anos à frente.',
			amountPositive: 'Introduz um valor superior a 0\u00a0€, por exemplo 12,50.',
			amountDecimals: 'No máximo duas casas decimais.',
			amountMax: 'O valor pode ser, no máximo, 1.000.000\u00a0€.',
			noMembers: 'Não há membros.',
			invalidShare:
				'Pelo menos uma parte não é válida. Introduz um valor válido ou deixa o campo em branco.',
			invalidWeight: 'Introduz um número inteiro de 1 a 9 para pelo menos uma pessoa.',
			splitsEmpty: 'A divisão está vazia. Introduz pelo menos um valor.',
		},
	},
	split: {
		legend: 'Divisão',
		open: 'Alterar a divisão',
		equalSummary: '{count, plural, one {# pessoa} other {# pessoas}}',
		modeLabel: 'Divisão desta despesa fixa',
		equal: 'Por igual',
		manual: 'Manual',
		shares: 'Partes',
		weightHint: 'Dá a cada pessoa um peso de 1 a 9. Deixa em branco para não ter parte.',
		sharePlaceholder: '0,00',
		sumHintNoTotal: 'As partes têm de somar o valor total.',
		sumHint:
			'Distribuído {sum} de {total}, {state, select, match {certo} short {faltam {amount}} other {{amount} a mais}}',
	},
	errors: {
		saveCreated: 'Não foi possível adicionar a despesa fixa',
		saveUpdated: 'Não foi possível atualizar a despesa fixa',
		action: 'Não foi possível guardar a alteração',
		delete: 'Não foi possível eliminar a despesa fixa',
		actionFallback: '{subject}. Tenta novamente daqui a pouco.',
		notOwner: 'Só quem criou esta despesa fixa ou um admin da casa pode fazer isso.',
		gone: 'Esta despesa fixa já não existe. Recarrega a lista.',
		euroOnly: 'Por agora, as despesas fixas só são suportadas em euros.',
		invalidRequest: 'O pedido não era válido.',
		memberNotInWg: 'Pelo menos um membro já não está nesta casa.',
		paidByMustIncludeCaller:
			'Para alterares o valor, o pagador ou as partes, tens de ser o pagador ou ter uma parte superior a 0 €.',
		changedSave:
			'Esta despesa fixa foi registada como despesa ou alterada entretanto. A lista foi recarregada. Edita-a novamente.',
		changedAction:
			'Esta despesa fixa acabou de ser registada como despesa ou alterada. A lista foi recarregada. Tenta novamente.',
		amountInvalid: 'Verifica o valor.',
		descriptionInvalid: 'Escreve uma descrição.',
		intervalInvalid: 'Escolhe um intervalo válido.',
		dueDateInvalid: 'Verifica o próximo vencimento.',
		splitsMismatch: 'Os valores não batem certo: as partes têm de somar exatamente o total.',
		idInvalid: 'Não foi possível identificar o registo.',
		deleteFailed: 'Recarrega a lista e verifica se o registo ainda existe.',
	},
} satisfies Catalog<typeof de>;
