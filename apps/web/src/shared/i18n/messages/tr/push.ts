import type { Catalog } from '../catalog';
import type de from '../de/push';

export default {
	fallback: {
		wgName: 'Evin',
		someone: 'Biri',
		expense: 'bir gider',
		fixedCostTemplate: 'Bir sabit gider şablonu',
		creditor: 'biri',
		task: 'Bir görev',
		shoppingItem: 'bir şey',
		event: 'Etkinlik',
		supply: 'Stok ürünü',
		post: 'Gönderi',
		newMessage: 'Yeni mesaj',
		newReply: 'Yeni yanıt',
		newMention: 'Senden bahsedildi',
		soon: 'yakında',
	},
	eventTime: {
		allDay: '{date} (tüm gün)',
	},
	test: {
		title: 'ManaWG testi',
		body: '{wgName}: bildirimler çalışıyor.',
	},
	choreReminder: {
		title: 'Hatırlatma',
		sinceDay: '{actorName} hatırlatıyor: {title} görevi {day} gününden beri bekliyor.',
		sinceDate: '{actorName} hatırlatıyor: {title} görevi {date} tarihinden beri bekliyor.',
	},
	expenseCreated: {
		title: 'Yeni gider',
		body: '{wgName}: {actorName} gider ekledi: {title}, {amount}.',
	},
	expenseUpdated: {
		title: 'Gider değiştirildi',
		share: '{actorName} bir gideri değiştirdi: {title}. Payın: {from} → {to}',
		same: '{actorName} bir gideri değiştirdi: {title}. Payın aynı kaldı: {amount}.',
	},
	expenseDeleted: {
		title: 'Gider silindi',
		debtor: '{actorName} bir gideri sildi: {title}. Borcun {amount} azaldı.',
		payer: '{actorName} bir gideri sildi: {title}. Alacağın {amount} azaldı.',
	},
	recurringCharged: {
		title: 'Yeni sabit gider kaydı',
		body: 'Yeni sabit gider kaydı: {description} {amount}',
	},
	expenseReminder: {
		title: 'Hatırlatma',
		body: 'Hâlâ açık: {amount}, alacaklı: {creditor}.',
		bodyAged:
			'Hâlâ açık: {amount}, alacaklı: {creditor}. Bekleme süresi: {days, plural, one {bir gün} other {{days, number, ::group-off} gün}}.',
	},
	debtSettled: {
		title: 'Ödeşme kaydedildi',
		received: '{actorName} senden {amount} aldığını onayladı.',
		paid: '{actorName} sana {amount} ödedi. Bu doğru değilse gideri aç ve payı yeniden açık olarak işaretle.',
		paidCash:
			'{actorName} sana {amount} ödedi. Bu doğru değilse ödemeyi Para > Nakit ödemeler altında iptal et.',
	},
	paymentVoided: {
		title: 'Nakit ödeme iptal edildi',
		body: '{actorName} {amount} tutarındaki nakit ödemeyi iptal etti. Tutar yeniden açık.',
	},
	importCompleted: {
		title: 'İçe aktarma tamamlandı',
		body: '{wgName}: {actorName} {inserted, plural, one {{inserted, number, ::group-off} gider} other {{inserted, number, ::group-off} gider}} içe aktardı.',
	},
	announcementPosted: {
		title: 'Panoda yeni gönderi',
		body: '{wgName}, {actorName}: {title}',
	},
	announcementCommented: {
		title: 'Yeni yanıt',
		body: '{actorName} panoda yanıt verdi: {title}',
	},
	announcementResolved: {
		title: 'Pano gönderisi çözüldü',
		body: '{actorName} bir gönderiyi çözüldü olarak işaretledi: {title}',
	},
	memberJoined: {
		title: 'Yeni ev arkadaşı',
		body: '{wgName}: {actorName} eve katıldı.',
	},
	choreDue: {
		title: 'Temizlik çizelgesi',
		today: '{wgName}: bugün yapılacak görev: {title}.',
		tomorrow: '{wgName}: yarın yapılacak görev: {title}.',
		onDate: '{wgName}: {date} tarihinde yapılacak görev: {title}.',
		overdue:
			'{wgName}: {title} görevi {days, plural, one {{days, number, ::group-off} gündür} other {{days, number, ::group-off} gündür}} açık.',
		unassigned: 'Görevli kimse yok.',
		many: 'Seni bekleyen görevler: {titles}',
		manyOpen: '{wgName}, açık görevler: {titles}.',
	},
	shoppingAdded: {
		title: 'Alışveriş listesi',
		body: '{wgName}: {actorName} alışveriş listesine ekledi: {title}.',
		bodyMany:
			'{actorName} alışveriş listesine {count, plural, one {1 ürün} other {{count, number, ::group-off} ürün}} ekledi.',
	},
	shoppingTrip: {
		title: 'Alışveriş listesi',
		body: '{actorName} alışverişe çıkıyor. Listede {count, plural, one {1 ürün} other {{count, number, ::group-off} ürün}} var. Eksik var mı?',
	},
	eventCreated: {
		title: 'Yeni etkinlik',
		body: '{wgName}: {actorName} etkinlik ekledi: “{title}”, {when}.',
	},
	eventMoved: {
		title: 'Etkinlik taşındı',
		series: '{wgName}: {actorName} yinelenen “{title}” etkinliğini taşıdı.',
		single: '{wgName}: {actorName} “{title}” etkinliğini taşıdı. Yeni tarih: {when}.',
	},
	eventCancelled: {
		title: 'Etkinlik iptal edildi',
		series: '{wgName}: {actorName} yinelenen “{title}” etkinliğini iptal etti.',
		single: '{wgName}: {actorName} “{title}” etkinliğini iptal etti. Tarih: {when}.',
	},
	eventUpcoming: {
		title: 'Yarın etkinlik var',
		allDay: '{wgName}, yarın: “{title}”, {when}.',
		timed: '{wgName}, yarın: “{title}”, {when}.',
	},
	eventToday: {
		title: 'Bugün etkinlik var',
		allDay: '{wgName}, bugün: “{title}” tüm gün sürüyor.',
		ongoing: '{wgName}, bugün: “{title}” devam ediyor.',
		timed: '{wgName}, bugün: “{title}”, {when}.',
	},
	lowStock: {
		title: 'Stok azalıyor',
		body: '{wgName}, azalıyor: {itemName}.',
		bodyDetail: '{wgName}, azalıyor: {itemName} (kalan: {quantity}, sınır: {threshold}).',
	},
	chatMessage: {
		title: 'Sohbet: {wgName}',
		body: '{sender}: {preview}',
	},
	chatMention: {
		title: '{sender} senden bahsetti',
		body: '{sender} senden bahsetti: {preview}',
	},
} satisfies Catalog<typeof de>;
