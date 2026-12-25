import type { Catalog } from '../catalog';
import type de from '../de/standalone';

export default {
	errorPage: {
		somethingWrong: 'Algo ha salido mal',
		tryAgain: 'Intentar de nuevo',
		toHome: 'Ir a la página de inicio',
		report: 'Informar de un problema por correo',
		reloadHint: 'Vuelve a cargar la página.',
	},
	time: {
		unknownDate: 'Fecha desconocida',
		unknownTime: 'Hora desconocida',
		rangeTo: 'a',
	},
	push: {
		unreadable: 'No se pudo leer la notificación.',
	},
} satisfies Catalog<typeof de>;
