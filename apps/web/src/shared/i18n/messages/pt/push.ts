import type { Catalog } from '../catalog';
import type de from '../de/push';

export default {
	fallback: {
		wgName: 'casa',
		someone: 'Alguém',
		expense: 'uma despesa',
		fixedCostTemplate: 'Um modelo de despesa fixa',
		creditor: 'alguém',
		task: 'Uma tarefa',
		shoppingItem: 'algo',
		event: 'Evento',
		supply: 'Artigo da despensa',
		post: 'Publicação',
		newMessage: 'Nova mensagem',
		newReply: 'Nova resposta',
		newMention: 'Nova menção',
		soon: 'em breve',
	},
	eventTime: {
		allDay: '{date} (todo o dia)',
	},
	test: {
		title: 'Teste do ManaWG',
		body: 'As notificações de {wgName} estão a funcionar.',
	},
	choreReminder: {
		title: 'Lembrete',
		sinceDay: '{actorName} lembra-te: {title} está por fazer desde {day}.',
		sinceDate: '{actorName} lembra-te: {title} está por fazer desde {date}.',
	},
	expenseCreated: {
		title: 'Nova despesa',
		body: '{actorName} adicionou {title} no valor de {amount} em {wgName}.',
	},
	expenseUpdated: {
		title: 'Despesa alterada',
		share: '{actorName} alterou {title}: a tua parte {from} → {to}',
		same: '{actorName} alterou {title}. A tua parte continua a ser {amount}.',
	},
	expenseDeleted: {
		title: 'Despesa eliminada',
		debtor: '{actorName} eliminou {title}. Deves menos {amount}.',
		payer: '{actorName} eliminou {title}. Tens a receber menos {amount}.',
	},
	recurringCharged: {
		title: 'Novo registo de despesa fixa',
		body: 'Novo registo de despesa fixa: {description} {amount}',
	},
	expenseReminder: {
		title: 'Lembrete',
		body: '{amount} a {creditor}, ainda por pagar.',
		bodyAged:
			'{amount} a {creditor}, por pagar há {days, plural, =0 {{days, number, ::group-off} dias} one {um dia} other {{days, number, ::group-off} dias}}.',
	},
	debtSettled: {
		title: 'Acerto registado',
		received: '{actorName} confirmou que recebeu {amount} de ti.',
		paid: '{actorName} pagou-te {amount}. Se não estiver certo, abre a despesa e volta a marcar a parte como por pagar.',
		paidCash:
			'{actorName} pagou-te {amount}. Se não estiver certo, anula o pagamento em Dinheiro > Pagamentos em dinheiro.',
	},
	paymentVoided: {
		title: 'Pagamento em dinheiro anulado',
		body: '{actorName} anulou o pagamento em dinheiro de {amount}. O valor volta a estar por pagar.',
	},
	importCompleted: {
		title: 'Importação concluída',
		body: '{actorName} importou {inserted, plural, =0 {{inserted, number, ::group-off} despesas} one {{inserted, number, ::group-off} despesa} other {{inserted, number, ::group-off} despesas}} para {wgName}.',
	},
	announcementPosted: {
		title: 'Nova publicação no quadro',
		body: '{actorName} em {wgName}: {title}',
	},
	announcementCommented: {
		title: 'Nova resposta',
		body: '{actorName} respondeu no quadro de avisos: {title}',
	},
	announcementResolved: {
		title: 'Publicação do quadro resolvida',
		body: '{actorName} marcou uma publicação como resolvida: {title}',
	},
	memberJoined: {
		title: 'Alguém novo na casa',
		body: '{actorName} entrou em {wgName}.',
	},
	choreDue: {
		title: 'Escala de limpezas',
		today: '{title} é para hoje em {wgName}.',
		tomorrow: '{title} é para amanhã em {wgName}.',
		onDate: '{title} é para {date} em {wgName}.',
		overdue:
			'{title} está por fazer em {wgName} há {days, plural, =0 {{days, number, ::group-off} dias} one {{days, number, ::group-off} dia} other {{days, number, ::group-off} dias}}.',
		unassigned: 'Ainda sem responsável.',
		many: 'Por fazer para ti: {titles}',
		manyOpen: 'Por fazer em {wgName}: {titles}.',
	},
	shoppingAdded: {
		title: 'Lista de compras',
		body: '{actorName} adicionou {title} à lista de compras em {wgName}.',
		bodyMany:
			'{actorName} adicionou {count, plural, =0 {{count, number, ::group-off} artigos} one {1 artigo} other {{count, number, ::group-off} artigos}} à lista de compras.',
	},
	shoppingTrip: {
		title: 'Lista de compras',
		body: '{actorName} vai às compras. {count, plural, =0 {Há {count, number, ::group-off} coisas} one {Há 1 coisa} other {Há {count, number, ::group-off} coisas}} na lista. Falta alguma coisa?',
	},
	eventCreated: {
		title: 'Novo evento',
		body: '{actorName} adicionou “{title}” em {wgName} para {when}.',
	},
	eventMoved: {
		title: 'Evento alterado',
		series: '{actorName} mudou a data do evento recorrente “{title}” em {wgName}.',
		single: '{actorName} mudou “{title}” em {wgName} para {when}.',
	},
	eventCancelled: {
		title: 'Evento cancelado',
		series: '{actorName} cancelou o evento recorrente “{title}” em {wgName}.',
		single: '{actorName} cancelou “{title}” de {when} em {wgName}.',
	},
	eventUpcoming: {
		title: 'Evento amanhã',
		allDay: 'Amanhã em {wgName}: “{title}”, {when}.',
		timed: 'Amanhã em {wgName}: “{title}”, {when}.',
	},
	eventToday: {
		title: 'Evento hoje',
		allDay: 'Hoje em {wgName}: “{title}” dura todo o dia.',
		ongoing: 'Hoje em {wgName}: “{title}” ainda está a decorrer.',
		timed: 'Hoje em {wgName}: “{title}”, {when}.',
	},
	lowStock: {
		title: 'Despensa a acabar',
		body: 'Está a acabar em {wgName}: {itemName}.',
		bodyDetail: 'Está a acabar em {wgName}: {itemName} ({quantity} de {threshold}).',
	},
	chatMessage: {
		title: 'Chat de {wgName}',
		body: '{sender}: {preview}',
	},
	chatMention: {
		title: '{sender} mencionou-te',
		body: '{sender} mencionou-te: {preview}',
	},
} satisfies Catalog<typeof de>;
