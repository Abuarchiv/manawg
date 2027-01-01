import type { Catalog } from '../catalog';
import type de from '../de/audit';

/** Portuguese verbs change with the person: second person for the reader's own rows, third person otherwise. */
const v = (you: string, other: string) => `{self, select, yes {${you}} other {${other}}}`;

export default {
	summary: '{actorName} {text}',
	absenceCreated: { feed: `${v('adicionaste', 'adicionou')} uma ausência.` },
	absenceUpdated: { feed: `${v('alteraste', 'alterou')} uma ausência.` },
	absenceDeleted: { feed: `${v('removeste', 'removeu')} uma ausência.` },
	announcementCommentCreated: { feed: `${v('escreveste', 'escreveu')} uma resposta.` },
	announcementCommentUpdated: { feed: `${v('atualizaste', 'atualizou')} uma resposta.` },
	announcementCommentDeleted: {
		feed: `${v('eliminaste', 'eliminou')} uma resposta{moderated, select, yes { como admin} other {}}.`,
	},
	announcementReactionAdded: { feed: `${v('reagiste', 'reagiu')} com “{reaction}”.` },
	announcementReactionRemoved: { feed: `${v('removeste', 'removeu')} uma reação.` },
	announcementCreated: { feed: `${v('criaste', 'criou')} uma publicação no quadro de avisos.` },
	announcementUpdated: {
		feed: `{change, select, resolved {${v('marcaste', 'marcou')} uma publicação do quadro como resolvida.} open {${v('reabriste', 'reabriu')} uma publicação do quadro.} other {${v('atualizaste', 'atualizou')} uma publicação do quadro.}}`,
	},
	announcementDeleted: { feed: `${v('eliminaste', 'eliminou')} uma publicação do quadro.` },
	calendarFeedCreated: { feed: `${v('criaste', 'criou')} o link do calendário.` },
	calendarFeedRotated: { feed: `${v('renovaste', 'renovou')} o link do calendário.` },
	calendarFeedRevoked: { feed: `${v('terminaste', 'terminou')} a subscrição do calendário.` },
	chatMessageCreated: { feed: `${v('enviaste', 'enviou')} uma mensagem no chat.` },
	chatMessageEdited: { feed: `${v('editaste', 'editou')} uma mensagem do chat.` },
	chatMessageDeleted: { feed: `${v('eliminaste', 'eliminou')} uma mensagem do chat.` },
	choreCreated: { feed: `${v('adicionaste', 'adicionou')} {title} à escala de limpezas.` },
	choreUpdated: { feed: `${v('atualizaste', 'atualizou')} {title}.` },
	choreDeleted: { feed: `${v('removeste', 'removeu')} {title} da escala de limpezas.` },
	choreCompleted: { feed: `${v('marcaste', 'marcou')} {title} como feita.` },
	choreCompletionUndone: { feed: `${v('anulaste', 'anulou')} a marcação de {title} como feita.` },
	choreSkipped: { feed: `${v('saltaste', 'saltou')} esta ronda de {title}.` },
	eventCreated: { feed: `${v('adicionaste', 'adicionou')} o evento “{title}”.` },
	eventUpdated: {
		feed: `{occurrence, select, cancel {${v('removeste', 'removeu')} uma data da série “{title}”.} change {${v('alteraste', 'alterou')} uma data da série “{title}”.} other {${v('atualizaste', 'atualizou')} o evento “{title}”.}}`,
	},
	eventDeleted: { feed: `${v('removeste', 'removeu')} o evento “{title}”.` },
	expenseCreated: { feed: `${v('adicionaste', 'adicionou')} {description}.` },
	expenseUpdated: {
		feed: `${v('atualizaste', 'atualizou')} {description}{amountChange, select, yes { de {from} para {to}} other {}}.`,
	},
	expenseDeleted: { feed: `${v('removeste', 'removeu')} {description}.` },
	expenseSplitSettled: { feed: `${v('acertaste', 'acertou')} uma parte de {description}.` },
	expenseSplitReopened: { feed: `${v('reabriste', 'reabriu')} uma parte de {description}.` },
	expenseDebtSettled: {
		feed: `${v('acertaste', 'acertou')} {count, plural, =0 {# partes por pagar} one {# parte por pagar} other {# partes por pagar}}.`,
	},
	expenseDebtSettledManual: {
		feed: '{self, select, yes {registaste} other {registou}} um pagamento de {amount}.',
	},
	expenseDebtSettledManualVoided: {
		feed: '{self, select, yes {anulaste} other {anulou}} um pagamento de {amount}.',
	},
	expenseReminderSent: {
		feed: `${v('enviaste', 'enviou')} um lembrete a {debtorName} sobre os valores por pagar a {creditorName}.`,
	},
	importCompleted: {
		feed: `${v('importaste', 'importou')} {inserted, plural, =0 {# despesas} one {# despesa} other {# despesas}}.`,
	},
	importUndone: {
		feed: `${v('anulaste', 'anulou')} uma importação ({removed, plural, =0 {# despesas} one {# despesa} other {# despesas}}).`,
	},
	inventoryCreated: { feed: `${v('adicionaste', 'adicionou')} {name} à despensa.` },
	inventoryUpdated: { feed: `${v('atualizaste', 'atualizou')} {name} na despensa.` },
	inventoryDeleted: {
		feed: `${v('removeste', 'removeu')} {hasName, select, yes {{name}} other {um artigo}} da despensa.`,
	},
	inventoryConsumed: {
		feed: `${v('tiraste', 'tirou')} {quantity} {unitKey, select, piece {{count, plural, =1 {un.} other {un.}}} litre {L} kilogram {kg} roll {{count, plural, =1 {rolo} other {rolos}}} pack {{count, plural, =1 {embalagem} other {embalagens}}} other {{unit}}} de {name}.`,
	},
	memberInvited: { feed: `${v('enviaste', 'enviou')} um convite por e-mail.` },
	memberJoined: { feed: `${v('entraste', 'entrou')} na casa por convite.` },
	memberReactivated: { feed: `${v('reintegraste', 'reintegrou')} {name}.` },
	memberDeactivated: { feed: `${v('registaste', 'registou')} a saída de {name}.` },
	memberRenamed: {
		feed: '{self, select, yes {{byOther, select, yes {mudaste o nome de {before} para {after}.} other {mudaste o teu nome (antes {before}).}}} other {{byOther, select, yes {mudou o nome de {before} para {after}.} other {mudou o próprio nome (antes {before}).}}}}',
	},
	memberAdminTransferred: {
		feed: `${v('passaste', 'passou')} a função de admin a {name}.`,
	},
	memberAccountDeletionRequested: {
		feed: `${v('pediste', 'pediu')} a eliminação da conta e ${v('saíste', 'saiu')} da casa.{hasNewAdmin, select, yes { {newAdminName} é agora admin.} other {}}`,
	},
	notificationSettingsUpdated: {
		feed: `${v('alteraste', 'alterou')} as definições de notificações.`,
	},
	notificationPushSubscribed: { feed: `${v('ativaste', 'ativou')} o Web Push.` },
	notificationPushUnsubscribed: { feed: `${v('desativaste', 'desativou')} o Web Push.` },
	recurringCreated: {
		feed: `${v('guardaste', 'guardou')} {description} como modelo de despesa fixa.`,
	},
	recurringPaused: { feed: `${v('pausaste', 'pausou')} a despesa fixa {description}.` },
	recurringResumed: { feed: `${v('retomaste', 'retomou')} a despesa fixa {description}.` },
	recurringUpdated: {
		feed: `${v('atualizaste', 'atualizou')} o modelo de despesa fixa {description}.`,
	},
	recurringDeleted: {
		feed: `${v('eliminaste', 'eliminou')} o modelo de despesa fixa {description}.`,
	},
	recurringCharged: {
		feed: '{description} foi adicionado automaticamente a partir das despesas fixas.',
	},
	recurringAutoPaused: {
		feed: 'O modelo de despesa fixa {description} foi posto em pausa automaticamente.',
	},
	recurringAdvanced: {
		feed: '{description} foi criado a partir de um modelo de despesa fixa.',
	},
	shoppingCreated: { feed: `${v('adicionaste', 'adicionou')} {title} à lista de compras.` },
	shoppingUpdated: { feed: `${v('alteraste', 'alterou')} {name}.` },
	shoppingBought: { feed: `${v('compraste', 'comprou')} {name}.` },
	shoppingReopened: { feed: `${v('reabriste', 'reabriu')} {name}.` },
	shoppingDeleted: { feed: `${v('removeste', 'removeu')} {name} da lista de compras.` },
	shoppingTripAnnounced: { feed: `${v('vais', 'vai')} às compras.` },
	shoppingClearedBought: {
		feed: `${v('removeste', 'removeu')} {count, plural, =0 {# artigos comprados} one {# artigo comprado} other {# artigos comprados}}.`,
	},
	wgCreated: { feed: `${v('criaste', 'criou')} a casa.` },
	wgUpdated: { feed: `${v('alteraste', 'alterou')} as definições da casa.` },
	wgInviteCreated: { feed: `${v('criaste', 'criou')} um convite.` },
	wgInviteRevoked: { feed: `${v('revogaste', 'revogou')} um convite.` },
	timeline: {
		system: 'Sistema',
		shoppingBought: 'Comprado: {name}',
		shoppingAdded: 'Adicionado: {name}',
		choreDone: 'Feito: {title}',
		recurringFromTemplate: 'Adicionado a partir das despesas fixas: {description}',
		recurringCreated: 'Adicionado às despesas fixas: {description}',
		absenceAway:
			'{self, select, yes {estás} other {está}} fora {length, select, day {a {range}} other {({range})}}.',
	},
	detail: {
		withImage: 'com imagem',
		splitCount: 'dividido entre {count, plural, =0 {# pessoas} one {# pessoa} other {# pessoas}}',
		everyDays: '{days, plural, =1 {todos os dias} other {a cada # dias}}',
		everyMonths: '{months, plural, =1 {todos os meses} other {a cada # meses}}',
		nextDue: 'próximo vencimento {date}',
		renamed: '“{before}” chama-se agora “{after}”',
		currencyChanged: 'moeda {before} → {after}',
		timeZoneChanged: 'fuso horário {before} → {after}',
	},
} satisfies Catalog<typeof de>;
