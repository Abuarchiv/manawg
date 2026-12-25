import type { Catalog } from '../catalog';
import type de from '../de/standalone';

export default {
	errorPage: {
		somethingWrong: 'Bir şeyler ters gitti',
		tryAgain: 'Tekrar dene',
		toHome: 'Ana sayfaya git',
		report: 'Sorunu e-postayla bildir',
	},
	time: {
		unknownDate: 'Tarih bilinmiyor',
		unknownTime: 'Zaman bilinmiyor',
		rangeTo: '–',
	},
	story: {
		replyBody: '@{name} “{subject}” hakkında: {reply}',
	},
	push: {
		unreadable: 'Bildirim okunamadı.',
	},
} satisfies Catalog<typeof de>;
