import type { Catalog } from '../catalog';
import type de from '../de/meta';

export default {
	brand: {
		title: 'ManaWG, a app para a casa: despesas, compras e escala de limpezas',
		description:
			'Com o ManaWG, vocês dividem despesas, organizam as compras e distribuem as tarefas na escala de limpezas. A app é grátis e funciona no browser.',
	},
	manifest: {
		description:
			'Despesas, escala de limpezas, compras e quadro de avisos para a tua casa, também sem ligação.',
		shortcutName: 'Juntar-me a uma casa',
		shortcutShortName: 'Entrar',
		shortcutDescription: 'Junta-te a uma casa com um link de convite',
	},
	authReset: { title: 'Repor palavra-passe' },
	agentConsent: {
		title: 'Ligar um assistente de IA',
		description: 'Permite que um assistente de IA aceda às tuas casas no ManaWG.',
	},
	invite: {
		title: 'Recebeste um convite para uma casa',
		description:
			'Junta-te à tua casa no ManaWG: despesas, escala de limpezas, compras e quadro de avisos. Grátis, no browser.',
	},
	discover: {
		description:
			'{description} A app para a casa: despesas, escala de limpezas, compras e quadro de avisos.',
	},
	join: {
		title: 'Criar uma casa ou juntar-te a uma',
		description: 'Cria uma casa ou junta-te a uma com um convite.',
	},
	signIn: { title: 'Iniciar sessão' },
	notFound: { title: 'Página não encontrada' },
	offline: { title: 'Sem ligação' },
	register: {
		title: 'Criar conta',
		description: 'Cria a tua conta ManaWG para configurares uma casa ou te juntares a uma.',
	},
	wg: { fallbackName: 'Casa', notFound: 'Casa não encontrada' },
	pages: {
		recurring: 'Despesas fixas',
		statement: 'Resumo mensal',
		activity: 'Atividade',
		expenses: 'Despesas',
		chat: 'Chat',
		shopping: 'Compras',
		settings: 'Definições',
		import: 'Importar despesas',
		calendar: 'Calendário',
		reminders: 'Lembretes',
		pinboard: 'Quadro de avisos',
		chores: 'Escala de limpezas',
		supplies: 'Despensa',
	},
} satisfies Catalog<typeof de>;
