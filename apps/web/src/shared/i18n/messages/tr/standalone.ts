import type { Catalog } from '../catalog';
import type de from '../de/standalone';

export default {
	errorPage: {
		somethingWrong: 'Bir şeyler ters gitti',
		tryAgain: 'Tekrar dene',
		toHome: 'Ana sayfaya git',
		report: 'Sorunu e-postayla bildir',
		reloadHint: 'Lütfen sayfayı yeniden yükle.',
	},
	time: {
		unknownDate: 'Tarih bilinmiyor',
		unknownTime: 'Zaman bilinmiyor',
		rangeTo: '–',
	},
	push: {
		unreadable: 'Bildirim okunamadı.',
	},
} satisfies Catalog<typeof de>;
