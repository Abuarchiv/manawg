import type { Catalog } from '../catalog';
import type de from '../de/server-pages';

export default {
	unsubscribe: {
		statement: {
			title: 'Aylık hesap özeti aboneliğinden çık',
			question: 'Aylık hesap özeti aboneliğinden çıkmak istiyor musun?',
			explain:
				'Her ayın başında hesap özeti artık e-postayla gönderilmeyecek. Uygulamada görmeye devam edebilirsin.',
			done: 'Aylık hesap özeti artık e-postayla gönderilmeyecek. Uygulamadaki Ayarlar bölümünden yeniden açabilirsin.',
		},
		reminders: {
			title: 'Hatırlatma aboneliğinden çık',
			question: 'Açık tutarlarla ilgili hatırlatmaları kapatmak istiyor musun?',
			explain:
				'Ev arkadaşların açık tutarları sana artık e-posta ya da anlık bildirimle hatırlatamayacak. Bakiyelerin uygulamada görünmeye devam eder.',
			done: 'Artık hatırlatma almayacaksın. Uygulamadaki Ayarlar bölümünden yeniden açabilirsin.',
		},
		onboarding: {
			title: 'Kurulum ipuçları aboneliğinden çık',
			question: 'Evi kurmaya yönelik ipuçlarını kapatmak istiyor musun?',
			explain:
				'Ev arkadaşlarını davet etmeni hatırlatan ya da ilk kişinin katıldığını bildiren e-postalar artık gelmeyecek. Uygulamada hiçbir şey değişmez.',
			done: 'Kurulum ipuçları artık e-postayla gönderilmeyecek.',
		},
		submit: 'Abonelikten çık',
		hint: 'Ayarlar bölümünden istediğin zaman yeniden açabilirsin.',
		doneTitle: 'Abonelikten çıkıldı',
		doneHeading: 'Abonelikten çıktın.',
		invalidTitle: 'Geçersiz bağlantı',
		invalidBody:
			'Bu bağlantı geçersiz ya da süresi dolmuş. Ayarı uygulamadaki Ayarlar bölümünden değiştir.',
	},
} satisfies Catalog<typeof de>;
