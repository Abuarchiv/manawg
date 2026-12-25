import type { Catalog } from '../catalog';
import type de from '../de/server-pages';

export default {
	unsubscribe: {
		statement: {
			title: 'Deixar de receber o resumo mensal',
			question: 'Deixar de receber o resumo mensal?',
			explain:
				'Vais deixar de receber o resumo por e-mail no início de cada mês. Continua disponível na app.',
			done: 'Já não vais receber o resumo mensal por e-mail. Podes voltar a ativá-lo nas Definições da app.',
		},
		reminders: {
			title: 'Deixar de receber lembretes',
			question: 'Deixar de receber lembretes de valores por pagar?',
			explain:
				'Os teus colegas de casa deixam de poder lembrar-te de valores por pagar por e-mail ou push. Os teus saldos continuam visíveis na app.',
			done: 'Já não vais receber lembretes. Podes voltar a ativá-los nas Definições da app.',
		},
		onboarding: {
			title: 'Deixar de receber dicas de configuração',
			question: 'Deixar de receber dicas para configurar a casa?',
			explain:
				'Deixas de receber e-mails a lembrar-te de convidar os teus colegas de casa ou a avisar que já entrou a primeira pessoa. Na app nada muda.',
			done: 'Já não vais receber dicas de configuração por e-mail.',
		},
		submit: 'Cancelar subscrição',
		hint: 'Podes voltar a ativar nas Definições a qualquer momento.',
		doneTitle: 'Subscrição cancelada',
		doneHeading: 'Subscrição cancelada.',
		invalidTitle: 'Link inválido',
		invalidBody: 'Este link é inválido ou expirou. Altera a opção na app, em Definições.',
	},
} satisfies Catalog<typeof de>;
