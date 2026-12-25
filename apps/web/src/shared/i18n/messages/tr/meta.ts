import type { Catalog } from '../catalog';
import type de from '../de/meta';

export default {
	brand: {
		title: 'ManaWG, ev arkadaşı uygulaması: giderler, alışveriş ve temizlik çizelgesi',
		description:
			'ManaWG ile giderleri bölüşür, alışverişi düzenler ve temizlik çizelgesinde görevleri paylaşırsınız. Uygulama ücretsizdir ve tarayıcıda çalışır.',
	},
	manifest: {
		description:
			'Eviniz için giderler, temizlik çizelgesi, alışveriş ve pano; çevrimdışı da kullanılabilir.',
		shortcutName: 'Ortak eve katıl',
		shortcutShortName: 'Katıl',
		shortcutDescription: 'Davet bağlantısıyla bir eve katıl',
	},
	authReset: { title: 'Şifreyi sıfırla' },
	agentConsent: {
		title: 'Yapay zekâ asistanı bağla',
		description: 'Bir yapay zekâ asistanının ManaWG’deki evlerine erişmesine izin ver.',
	},
	invite: {
		title: 'Bir eve davet edildin',
		description:
			'ManaWG’de evine katıl: giderler, temizlik çizelgesi, alışveriş ve pano. Ücretsiz, tarayıcıda.',
	},
	discover: {
		description:
			'{description} Giderler, temizlik çizelgesi, alışveriş ve pano için ev arkadaşı uygulaması.',
	},
	join: {
		title: 'Ortak ev oluştur ya da bir eve katıl',
		description: 'Bir ev oluştur ya da davetle bir eve katıl.',
	},
	signIn: { title: 'Giriş yap' },
	notFound: { title: 'Sayfa bulunamadı' },
	offline: { title: 'Çevrimdışı' },
	register: {
		title: 'Hesap oluştur',
		description: 'Ev kurmak ya da bir eve katılmak için ManaWG hesabını oluştur.',
	},
	wg: { fallbackName: 'Ev', notFound: 'Ev bulunamadı' },
	pages: {
		recurring: 'Sabit giderler',
		statement: 'Aylık hesap özeti',
		activity: 'Geçmiş',
		expenses: 'Giderler',
		chat: 'Sohbet',
		shopping: 'Alışveriş',
		settings: 'Ayarlar',
		import: 'Giderleri içe aktar',
		calendar: 'Takvim',
		reminders: 'Hatırlatmalar',
		pinboard: 'Pano',
		chores: 'Temizlik çizelgesi',
		supplies: 'Stoklar',
	},
} satisfies Catalog<typeof de>;
