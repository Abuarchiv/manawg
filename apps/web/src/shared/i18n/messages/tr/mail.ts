import type { Catalog } from '../catalog';
import type de from '../de/mail';

export default {
	shell: {
		linkFallback: 'Düğme çalışmazsa: {url}',
		legalNotice: 'Yasal bildirim',
		privacy: 'Gizlilik politikası',
		changeSettings: 'Ayarları değiştir',
		unsubscribe: 'Abonelikten çık',
	},
	welcome: {
		subject: 'ManaWG’ye hoş geldin',
		preheader: 'Üç adımda evin hazır.',
		title: 'Hesabın hazır.',
		intro:
			'{named, select, yes {Merhaba {firstName}. } other {}}ManaWG, giderleri, temizlik çizelgesini, alışverişi ve etkinlikleri evdeki herkes için tek yerde toplar.',
		stepCreate: 'Ortak ev kur veya davetle katıl',
		stepInvite: 'Ev arkadaşlarını davet et',
		stepFirstExpense: 'İlk gideri ekle',
		button: 'Evini ayarla',
		footer: 'Bu e-postayı, ManaWG hesabı oluşturduğun için alıyorsun.',
	},
	invitation: {
		subject: '{inviter} seni eve davet ediyor: {wgName}',
		title: '{inviter} seni eve davet ediyor: {wgName}.',
		eyebrow: 'Davet',
		preheader: '{count, plural, one {Evde zaten bir kişi var.} other {Evde zaten # kişi var.}}',
		captionOne: '{name} zaten üye.',
		captionMany: 'Zaten üye olanlar: {names}.',
		captionMore: 'Zaten üye olanlar: {names} ve {count} kişi daha.',
		button: 'Daveti kabul et',
		footer:
			'Bağlantı {days, plural, one {# gün} other {# gün}} geçerli. Adresini {inviter} girdi. Bu e-posta gönderildikten sonra saklamıyoruz.',
	},
	reminder: {
		subject: 'Hâlâ açık: {amount}, alacaklı: {creditor}',
		title: 'Hâlâ açık. Alacaklı: {creditor}.',
		amountLabel: 'Açık tutar',
		age: '{days, plural, =0 {Bugünden beri açık.} one {Bir gündür açık.} other {# gündür açık.}}',
		netted: 'En yeni kalemler. Ters yöndeki ödemeler ve giderler yukarıdaki tutardan düşüldü.',
		oneClick: 'Ödemeyi yaptıktan sonra uygulamaya kaydet. {creditor} orada hemen görür.',
		button: 'Giderleri aç',
		footer:
			'Aynı kişiden en fazla iki günde bir hatırlatma gelir; bunun için hatırlatmaların açık olması gerekir.',
	},
	secondMember: {
		subject: '{wgName}: {name} eve katıldı',
		preheader: 'Artık iki kişisiniz.',
		title: '{wgName}: {name} eve katıldı.',
		body: 'Artık giderleri, temizlik çizelgesini ve alışverişi birlikte yürütebilirsiniz.',
		button: 'Evi aç',
		footer: 'Bu e-posta yalnızca bir kez, evine ikinci kişi katıldığında gelir.',
	},
	soloInvite: {
		subject: '{wgName}: hâlâ tek başınasın',
		preheader: 'Tek bir bağlantıyla ev arkadaşların katılır.',
		eyebrow: 'Davet et',
		title: '{wgName}: hâlâ tek başınasın.',
		body: 'Davet bağlantısını uygulamadan WhatsApp, Signal veya e-postayla paylaş, herkes kendi giderlerini eklesin.',
		button: 'Ev arkadaşı davet et',
		footer: 'Bu e-posta yalnızca bir kez, evi kurduktan bir gün sonra gelir.',
	},
	soloInviteFollowUp: {
		subject: '{wgName} hâlâ ev arkadaşlarını bekliyor',
		preheader: 'Tek dokunuşla WhatsApp hazır davetle açılır.',
		title: '{wgName}: hâlâ tek başınasın.',
		body: 'ManaWG yalnızca ev arkadaşlarınla işe yarar: giderler ve temizlik çizelgesi için en az iki kişi gerekir. Düğme, hazır bir mesaj ve davet bağlantınla WhatsApp’ı açar.',
		link: 'Signal veya e-postayı mı tercih edersin? Bu bağlantıyı gönder: {url}',
		button: 'WhatsApp ile davet et',
		openFlat: 'Evini aç',
		footer: 'Bu, bu evle ilgili ikinci ve son hatırlatma.',
	},
	accountDeleted: {
		subject: 'Hesabın silindi',
		preheader: 'Girişin kaldırıldı.',
		title: 'Hesabın silindi.',
		removed:
			'Girişin ile anlık bildirim ve takvim aboneliklerin kaldırıldı. Diğerleri için tutarlar tutsun diye adın evdeki eski kayıtlarda kalır.',
		thanks:
			'Birlikte geçen zaman için teşekkürler. İstediğin zaman yeni bir hesap oluşturabilirsin.',
		footer: 'Bu, bizden alacağın son e-posta.',
	},
	moveOut: {
		subject: 'Evden ayrılışın: {wgName}',
		preheaderOpen: 'Ayrılırken açık kalan bakiyelerin.',
		preheaderSettled: 'Her şey ödendi.',
		title: 'Evden ayrıldın: {wgName}.',
		intro:
			'Son özetin burada: {wgName}. Diğerleri için tutarlar tutsun diye kayıtların evde kalır.',
		settled: 'Açık bakiyen yok. Her şey ödendi.',
		row: '{direction, select, owes {Alacaklı: {name}} other {Borçlu: {name}}}',
		settleUp:
			'Ev arkadaşlarınla doğrudan ödeşin. Gerekirse evin bir yöneticisi erişimini yeniden açabilir.',
		footer: 'Bu e-posta yalnızca bir kez, bir evden ayrıldığında gelir.',
	},
	statement: {
		subject: 'Hesap özeti hazır: {month}',
		title: 'Hesap özeti hazır: {month}.',
		preheader:
			'{people, plural, one {# kişi} other {# kişi}}, {expenses, plural, one {# gider} other {# gider}}, {status, select, settled {her şey ödendi} owed {alacağın: {amount}} multiple {birden fazla para biriminde açık tutarlar} other {borcun: {amount}}}.',
		segmentSettled: 'Her şey ödendi',
		segmentOwed: 'Alacağın',
		segmentOwes: 'Borcun',
		openAsOf: 'Açık, {date} itibarıyla',
		total: 'Toplam',
		expenses: 'Giderler',
		share: 'Payın',
		transferFrom: 'ödeyen: {name}',
		transferTo: 'alan: {name}',
		viewStatement: 'Özeti görüntüle',
		attached: 'Hesap özeti PDF olarak ekte.',
		cadence: 'Ayda bir, ayın 1’inde.',
	},
} satisfies Catalog<typeof de>;
