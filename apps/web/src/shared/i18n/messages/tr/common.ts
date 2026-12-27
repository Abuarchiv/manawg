import type { Catalog } from '../catalog';
import type de from '../de/common';
import standalone from './standalone';

export default {
	skipToContent: 'Ana içeriğe geç',
	loading: 'Yükleniyor…',
	reload: 'Yeniden yükle',
	opensInNewTab: '{label} (yeni sekmede açılır)',
	more: '{count, number} tane daha',
	unknownPerson: 'Bilinmiyor',
	errors: {
		withSubject: '{subject}: {detail}',
		network: 'Bağlantını kontrol edip tekrar dene.',
		retry: 'Birazdan tekrar dene.',
		rateLimited: 'Çok fazla istek. Biraz bekleyip tekrar dene.',
		readOnly: 'Uygulama şu anda bakımda ve salt okunur. Daha sonra tekrar dene.',
		maintenance: 'Uygulama şu anda bakımda. Daha sonra tekrar dene.',
		sessionExpired: 'Oturumunun süresi doldu. Yeniden giriş yap.',
		signInAgain: 'Yeniden giriş yap.',
		wgUnavailable: 'Evi güncel bağlantıyla yeniden aç.',
		invalidShareCode: 'Ev kodu geçersiz.',
		authInvalidated: 'Eve yeniden katıl.',
		queryTooLong: 'Arama terimi çok uzun.',
	},
	notificationWarning: {
		failed: 'Kaydedildi. Anlık bildirimlerin bir kısmı gönderilemedi.',
		unknown: 'Kaydedildi. Anlık bildirimin gönderildiği doğrulanamadı.',
	},
	loadError: {
		withoutDetail: '{lead}.',
		withDetail: '{lead}. {detail}',
		lead: {
			expenses: 'Giderler yüklenemedi',
		},
	},
	form: {
		missing: {
			title: 'Başlık eksik.',
			text: 'Metin eksik.',
			name: 'Ad eksik.',
			days: 'Tarihler eksik.',
			amount: 'Tutar eksik.',
			description: 'Açıklama eksik.',
			amountDescription: 'Tutar ve açıklama eksik.',
			split: 'Bölüşüm henüz tutmuyor.',
		},
		saving: 'Kaydediliyor…',
	},
	time: {
		unknown: standalone.time.unknownTime,
		justNow: 'az önce',
		minutesAgo: '{count} dk önce',
		hoursAgo: '{count} sa önce',
		yesterday: 'dün',
		daysAgo: '{count, plural, one {# gün} other {# gün}} önce',
		minutesAhead: '{count} dk sonra',
		hoursAhead: '{count} sa sonra',
		tomorrow: 'yarın',
		daysAhead: '{count, plural, one {# gün} other {# gün}} sonra',
		date: '{date}',
		todayDate: 'Bugün, {date}',
		tomorrowDate: 'Yarın, {date}',
		yesterdayDate: 'Dün, {date}',
		thisWeek: 'Bu hafta',
		lastWeek: 'Geçen hafta',
		weekOf: 'Hafta başlangıcı: {date}',
	},
} satisfies Catalog<typeof de>;
