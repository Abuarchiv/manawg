import type { Catalog } from '../catalog';
import type de from '../de/audit';

/** Turkish verbs change with the person: second person for the reader's own rows, third person otherwise. */
const v = (you: string, other: string) => `{self, select, yes {${you}} other {${other}}}`;

export default {
	summary: '{actorName} {text}',
	absenceCreated: { feed: `bir evde olmama kaydı ${v('ekledin', 'ekledi')}.` },
	absenceUpdated: { feed: `bir evde olmama kaydını ${v('değiştirdin', 'değiştirdi')}.` },
	absenceDeleted: { feed: `bir evde olmama kaydını ${v('sildin', 'sildi')}.` },
	announcementCommentCreated: { feed: `bir yanıt ${v('yazdın', 'yazdı')}.` },
	announcementCommentUpdated: { feed: `bir yanıtı ${v('güncelledin', 'güncelledi')}.` },
	announcementCommentDeleted: {
		feed: `{moderated, select, yes {yönetici olarak } other {}}bir yanıtı ${v('kaldırdın', 'kaldırdı')}.`,
	},
	announcementReactionAdded: { feed: `“{reaction}” tepkisi ${v('verdin', 'verdi')}.` },
	announcementReactionRemoved: { feed: `bir tepkiyi ${v('kaldırdın', 'kaldırdı')}.` },
	announcementCreated: { feed: `bir pano gönderisi ${v('oluşturdun', 'oluşturdu')}.` },
	announcementUpdated: {
		feed: `{change, select, resolved {bir pano gönderisini çözüldü olarak ${v('işaretledin', 'işaretledi')}.} open {bir pano gönderisini yeniden ${v('açtın', 'açtı')}.} other {bir pano gönderisini ${v('güncelledin', 'güncelledi')}.}}`,
	},
	announcementDeleted: { feed: `bir pano gönderisini ${v('kaldırdın', 'kaldırdı')}.` },
	calendarFeedCreated: { feed: `takvim akışını ${v('oluşturdun', 'oluşturdu')}.` },
	calendarFeedRotated: { feed: `takvim akışını ${v('yeniledin', 'yeniledi')}.` },
	calendarFeedRevoked: { feed: `takvim akışını ${v('iptal ettin', 'iptal etti')}.` },
	chatMessageCreated: { feed: `sohbete bir mesaj ${v('gönderdin', 'gönderdi')}.` },
	chatMessageEdited: { feed: `bir sohbet mesajını ${v('düzenledin', 'düzenledi')}.` },
	chatMessageDeleted: { feed: `bir sohbet mesajını ${v('sildin', 'sildi')}.` },
	choreCreated: { feed: `temizlik çizelgesine “{title}” görevini ${v('ekledin', 'ekledi')}.` },
	choreUpdated: { feed: `“{title}” görevini ${v('güncelledin', 'güncelledi')}.` },
	choreDeleted: {
		feed: `“{title}” görevini temizlik çizelgesinden ${v('kaldırdın', 'kaldırdı')}.`,
	},
	choreCompleted: { feed: `“{title}” görevini ${v('tamamladın', 'tamamladı')}.` },
	choreCompletionUndone: {
		feed: `“{title}” görevinin tamamlandı işaretini ${v('geri aldın', 'geri aldı')}.`,
	},
	choreSkipped: { feed: `“{title}” görevinin bu turunu ${v('atladın', 'atladı')}.` },
	eventCreated: { feed: `“{title}” etkinliğini ${v('ekledin', 'ekledi')}.` },
	eventUpdated: {
		feed: `{occurrence, select, cancel {“{title}” serisinden bir tarihi ${v('kaldırdın', 'kaldırdı')}.} change {“{title}” serisinde bir tarihi ${v('değiştirdin', 'değiştirdi')}.} other {“{title}” etkinliğini ${v('güncelledin', 'güncelledi')}.}}`,
	},
	eventDeleted: { feed: `“{title}” etkinliğini ${v('kaldırdın', 'kaldırdı')}.` },
	expenseCreated: { feed: `{description} giderini ${v('ekledin', 'ekledi')}.` },
	expenseUpdated: {
		feed: `{description} giderini ${v('güncelledin', 'güncelledi')}{amountChange, select, yes { (eski tutar: {from}, yeni tutar: {to})} other {}}.`,
	},
	expenseDeleted: { feed: `{description} giderini ${v('kaldırdın', 'kaldırdı')}.` },
	expenseSplitSettled: { feed: `{description} giderinde bir payı ${v('kapattın', 'kapattı')}.` },
	expenseSplitReopened: { feed: `{description} giderinde bir payı yeniden ${v('açtın', 'açtı')}.` },
	expenseDebtSettled: {
		feed: `{count, plural, one {# açık payı} other {# açık payı}} ${v('kapattın', 'kapattı')}.`,
	},
	expenseDebtSettledManual: {
		feed: '{amount} tutarında ödeme {self, select, yes {kaydettin} other {kaydetti}}.',
	},
	expenseDebtSettledManualVoided: {
		feed: '{amount} tutarındaki ödemeyi {self, select, yes {iptal ettin} other {iptal etti}}.',
	},
	expenseReminderSent: {
		feed: `{debtorName} adlı kişiye, {creditorName} adlı kişiye olan açık tutarlar için hatırlatma ${v('gönderdin', 'gönderdi')}.`,
	},
	importCompleted: {
		feed: `{inserted, plural, one {# gider} other {# gider}} içe ${v('aktardın', 'aktardı')}.`,
	},
	importUndone: {
		feed: `bir içe aktarmayı ${v('geri aldın', 'geri aldı')} ({removed, plural, one {# gider} other {# gider}}).`,
	},
	inventoryCreated: { feed: `stoklara {name} ${v('ekledin', 'ekledi')}.` },
	inventoryUpdated: { feed: `stoklardaki {name} kaydını ${v('güncelledin', 'güncelledi')}.` },
	inventoryDeleted: {
		feed: `stoklardan {hasName, select, yes {{name} kaydını} other {bir ürünü}} ${v('kaldırdın', 'kaldırdı')}.`,
	},
	inventoryConsumed: {
		feed: `stoklardan {quantity} {unitKey, select, piece {{count, plural, =1 {adet} other {adet}}} litre {L} kilogram {kg} roll {{count, plural, =1 {rulo} other {rulo}}} pack {{count, plural, =1 {paket} other {paket}}} other {{unit}}} {name} ${v('aldın', 'aldı')}.`,
	},
	memberInvited: { feed: `e-postayla bir davet ${v('gönderdin', 'gönderdi')}.` },
	memberJoined: { feed: `davetle eve ${v('katıldın', 'katıldı')}.` },
	memberReactivated: { feed: `{name} adlı üyeyi yeniden ${v('etkinleştirdin', 'etkinleştirdi')}.` },
	memberDeactivated: {
		feed: `{name} adlı üyeyi evden ayrıldı olarak ${v('işaretledin', 'işaretledi')}.`,
	},
	memberRenamed: {
		feed: '{self, select, yes {{byOther, select, yes {“{before}” adını “{after}” olarak değiştirdin.} other {adını değiştirdin (eski ad: {before}).}}} other {{byOther, select, yes {“{before}” adını “{after}” olarak değiştirdi.} other {adını değiştirdi (eski ad: {before}).}}}}',
	},
	memberAdminTransferred: {
		feed: `yönetici rolünü {name} adlı üyeye ${v('devrettin', 'devretti')}.`,
	},
	memberAccountDeletionRequested: {
		feed: `hesabın silinmesini ${v('istedin', 'istedi')} ve evden ${v('ayrıldın', 'ayrıldı')}.{hasNewAdmin, select, yes { Yeni yönetici: {newAdminName}.} other {}}`,
	},
	notificationSettingsUpdated: { feed: `bildirim ayarlarını ${v('değiştirdin', 'değiştirdi')}.` },
	notificationPushSubscribed: { feed: `Web Push özelliğini ${v('açtın', 'açtı')}.` },
	notificationPushUnsubscribed: { feed: `Web Push özelliğini ${v('kapattın', 'kapattı')}.` },
	recurringCreated: {
		feed: `{description} giderini sabit gider şablonu olarak ${v('kaydettin', 'kaydetti')}.`,
	},
	recurringPaused: { feed: `{description} sabit giderini ${v('duraklattın', 'duraklattı')}.` },
	recurringResumed: { feed: `{description} sabit giderini yeniden ${v('başlattın', 'başlattı')}.` },
	recurringUpdated: {
		feed: `{description} sabit gider şablonunu ${v('güncelledin', 'güncelledi')}.`,
	},
	recurringDeleted: { feed: `{description} sabit gider şablonunu ${v('sildin', 'sildi')}.` },
	recurringCharged: {
		feed: '{description} sabit giderlerden otomatik olarak eklendi.',
	},
	recurringAutoPaused: {
		feed: '{description} sabit gider şablonu otomatik olarak duraklatıldı.',
	},
	recurringAdvanced: {
		feed: '{description} bir sabit gider şablonundan oluşturuldu.',
	},
	shoppingCreated: { feed: `alışveriş listesine {title} ${v('ekledin', 'ekledi')}.` },
	shoppingUpdated: { feed: `{name} kaydını ${v('değiştirdin', 'değiştirdi')}.` },
	shoppingBought: { feed: `{name} ${v('aldın', 'aldı')}.` },
	shoppingReopened: { feed: `{name} kaydını listeye yeniden ${v('ekledin', 'ekledi')}.` },
	shoppingDeleted: { feed: `alışveriş listesinden {name} kaydını ${v('kaldırdın', 'kaldırdı')}.` },
	shoppingTripAnnounced: { feed: `alışverişe ${v('çıktın', 'çıktı')}.` },
	shoppingClearedBought: {
		feed: `{count, plural, one {alınan # ürünü} other {alınan # ürünü}} ${v('kaldırdın', 'kaldırdı')}.`,
	},
	wgCreated: { feed: `evi ${v('oluşturdun', 'oluşturdu')}.` },
	wgUpdated: { feed: `ev ayarlarını ${v('değiştirdin', 'değiştirdi')}.` },
	wgInviteCreated: { feed: `bir davet ${v('oluşturdun', 'oluşturdu')}.` },
	wgInviteRevoked: { feed: `bir daveti ${v('iptal ettin', 'iptal etti')}.` },
	timeline: {
		system: 'Sistem',
		shoppingBought: 'Alındı: {name}',
		shoppingAdded: 'Eklendi: {name}',
		choreDone: 'Tamamlandı: {title}',
		recurringFromTemplate: 'Sabit giderlerden eklendi: {description}',
		recurringCreated: 'Sabit giderlere eklendi: {description}',
		absenceAway:
			'{self, select, yes {{length, select, day {{range} tarihinde} other {{range} döneminde}} evde değilsin.} other {{length, select, day {{range} tarihinde} other {{range} döneminde}} evde değil.}}',
	},
	detail: {
		withImage: 'görselli',
		splitCount: '{count, plural, one {# kişi} other {# kişi}} arasında bölüşüldü',
		everyDays: '{days, plural, =1 {her gün} other {# günde bir}}',
		everyMonths: '{months, plural, =1 {her ay} other {# ayda bir}}',
		nextDue: 'sonraki vade {date}',
		renamed: '“{before}” artık “{after}” adını taşıyor',
		currencyChanged: 'para birimi {before} → {after}',
		timeZoneChanged: 'saat dilimi {before} → {after}',
	},
} satisfies Catalog<typeof de>;
