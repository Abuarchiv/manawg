import type { Catalog } from '../catalog';
import type de from '../de/common';
import standalone from './standalone';

export default {
	skipToContent: 'Saltar para o conteúdo principal',
	loading: 'A carregar…',
	reload: 'Recarregar',
	opensInNewTab: '{label} (abre num novo separador)',
	more: 'mais {count, number}',
	unknownPerson: 'Desconhecido',
	errors: {
		withSubject: '{subject}: {detail}',
		network: 'Verifica a tua ligação e tenta novamente.',
		retry: 'Tenta novamente daqui a pouco.',
		rateLimited: 'Demasiados pedidos. Espera um momento e tenta novamente.',
		readOnly: 'A app está em manutenção e só permite leitura. Tenta novamente mais tarde.',
		maintenance: 'A app está em manutenção neste momento. Tenta novamente mais tarde.',
		sessionExpired: 'A tua sessão expirou. Inicia sessão novamente.',
		signInAgain: 'Inicia sessão novamente.',
		wgUnavailable: 'Volta a abrir a casa através do link atual.',
		invalidShareCode: 'O código da casa não é válido.',
		authInvalidated: 'Volta a juntar-te à casa.',
		queryTooLong: 'O termo de pesquisa é demasiado longo.',
	},
	notificationWarning: {
		failed: 'Guardado. Não foi possível enviar todas as notificações push.',
		unknown: 'Guardado. Não foi possível confirmar o envio das notificações push.',
	},
	loadError: {
		withoutDetail: '{lead}.',
		withDetail: '{lead}. {detail}',
		lead: {
			expenses: 'Não foi possível carregar as despesas',
		},
	},
	form: {
		missing: {
			title: 'Falta o título.',
			text: 'Falta o texto.',
			name: 'Falta o nome.',
			days: 'Faltam as datas.',
			amount: 'Falta o valor.',
			description: 'Falta a descrição.',
			amountDescription: 'Faltam o valor e a descrição.',
			split: 'A divisão ainda não bate certo.',
		},
		saving: 'A guardar…',
	},
	time: {
		unknown: standalone.time.unknownTime,
		justNow: 'agora mesmo',
		minutesAgo: 'há {count} min',
		hoursAgo: 'há {count} h',
		yesterday: 'ontem',
		daysAgo: 'há {count, plural, =0 {# dias} one {# dia} other {# dias}}',
		minutesAhead: 'daqui a {count} min',
		hoursAhead: 'daqui a {count} h',
		tomorrow: 'amanhã',
		daysAhead: 'daqui a {count, plural, =0 {# dias} one {# dia} other {# dias}}',
		date: '{date}',
		todayDate: 'Hoje, {date}',
		tomorrowDate: 'Amanhã, {date}',
		yesterdayDate: 'Ontem, {date}',
		thisWeek: 'Esta semana',
		lastWeek: 'Semana passada',
		weekOf: 'Semana de {date}',
	},
} satisfies Catalog<typeof de>;
