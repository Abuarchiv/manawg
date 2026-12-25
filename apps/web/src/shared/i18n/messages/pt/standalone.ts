import type { Catalog } from '../catalog';
import type de from '../de/standalone';

export default {
	errorPage: {
		somethingWrong: 'Algo correu mal',
		tryAgain: 'Tentar novamente',
		toHome: 'Ir para a página inicial',
		report: 'Comunicar um problema por e-mail',
		reloadHint: 'Recarrega a página.',
	},
	time: {
		unknownDate: 'Data desconhecida',
		unknownTime: 'Hora desconhecida',
		rangeTo: 'a',
	},
	push: {
		unreadable: 'Não foi possível ler a notificação.',
	},
} satisfies Catalog<typeof de>;
