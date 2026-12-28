import type { Catalog } from '../catalog';
import type de from '../de/expenses-form';

export default {
	title: {
		editTemplate: 'Sabit gideri düzenle',
		editQueuedTemplate: 'Bekleyen sabit gideri düzenle',
		editQueuedExpense: 'Bekleyen gideri düzenle',
		edit: 'Gideri düzenle',
		add: 'Yeni gider',
	},
	submit: {
		saveTemplate: 'Sabit gideri kaydet',
		saveTemplateAria: 'Sabit gideri kaydet',
		saveAsExpense: 'Gider olarak kaydet',
		save: 'Gideri kaydet',
		saveAria: 'Gideri kaydet',
	},
	fields: {
		description: 'Açıklama',
		descriptionPlaceholder: 'örn. Market alışverişi',
		amount: 'Tutar',
		category: 'Kategori',
		date: 'Tarih',
		paidBy: 'Ödeyen',
		yourShare: 'Senin payın',
		dateMissing: 'Tarih seç',
		you: 'Sen',
		payerYou: '{name} (sen)',
		payerLocked: 'Sonradan değiştirilemez.',
	},
	actions: {
		loadServer: 'Sunucudaki sürümü yükle',
		keepDraft: 'Taslağımı koru',
	},
	draft: {
		replaceTitle: 'Taslak silinsin mi?',
		replaceBody:
			'Kaydetmediğin bilgilerin yerine “{description}” gelecek. Kaydedilmiş giderler kalır.',
		replaceKeep: 'Taslağı koru',
		replaceDiscard: 'Taslağı sil',
		closeTitle: 'Yazdıkların saklansın mı?',
		closeBody: 'Daha sonra devam edebilirsin.',
		closeContinue: 'Gidere dön',
		closeDiscard: 'Sil',
		closeKeep: 'Sonraya sakla',
		existingKept: 'Mevcut taslağın korunuyor.',
		replaceWith: 'Taslağı sil ve “{description}” kullan',
		kept: 'Taslak, henüz kaydedilmedi',
		clear: 'Temizle',
		notSynced: 'Henüz eşitlenmedi. Değişiklik, çevrimiçi olduğunda gönderilecek.',
	},
	split: {
		alone: 'Henüz yalnızsın. Gider yalnızca sana yazılır, sonra değiştirebilirsin.',
		toggleAria: 'Bölüşüm',
		equal: 'Eşit',
		equalAria: 'Bölüşüm: Eşit',
		manual: 'Elle',
		manualAria: 'Bölüşüm: Elle',
		shares: 'Paylar',
		sharesAria: 'Bölüşüm: Paylar oranında',
		weightAria:
			'{self, select, yes {Sen, pay ağırlığın} other {Pay ağırlığı: {name}}}, 1 ile 9 arası',
		weightHint: 'Her kişiye 1 ile 9 arasında bir ağırlık ver. Payı yoksa boş bırak.',
		lockedHint: 'Evden ayrılanların payları aynı kalır. Kalanı diğerleri bölüşür.',
		movedOut: '(ayrıldı)',
		shareAria:
			'{self, select, yes {Sen, senin payın} other {Pay: {name}}}, para birimi {currency, select, EUR {avro} other {{currency}}}',
		shareAriaMovedOut:
			'Pay: {name}, para birimi {currency, select, EUR {avro} other {{currency}}}, evden ayrıldı. Pay değişmez.',
		zeroHint: 'Payı yoksa boş bırak veya {zero} yaz.',
		settledShareLocked:
			'{previous} tutarındaki pay zaten ödendi: {name}{removed, select, yes {} other {; yeni tutar {next} olurdu}}. Önce giderde {name} yanındaki işareti kaldır.',
		participantsAria: 'Payı olan kişiler',
		distribute: 'Kalanı bölüştür',
	},
	extras: {
		addReceipt: 'Ekle',
		attached: 'Eklendi',
		receipt: 'Fiş',
		repeat: 'Tekrarla',
		never: 'Asla',
		repeatHint: '{date} tarihinde kendiliğinden yeniden eklenir ve Sabit giderler altında görünür.',
		readReceipt: 'Tutarı fişten oku',
		readingReceipt: 'Fiş okunuyor…',
		receiptFound: 'Okunan: {details}',
		receiptApply: 'Kullan',
		receiptNothing: 'Fişte tutar bulunamadı.',
		receiptMatches: 'Tutar zaten aynı.',
	},
	duplicate: {
		hint: 'Zaten girilmiş mi? {day}, ödeyen {name}: “{title}”',
	},
	blocked: {
		settledShare: 'Bu pay zaten ödendi: {name}.',
		amount: 'Tutar henüz doğru değil.',
		open: '{amount} kaldı',
		tooMuch: '{amount} fazla',
		ownShare: 'Senin payın olmadan bunu yalnızca {payer} girebilir.',
		uploading: 'Fiş hâlâ yükleniyor.',
	},
	intervals: {
		monthly: 'aylık',
		quarterly: '3 ayda bir',
		halfYearly: '6 ayda bir',
		yearly: 'yıllık',
		everyMonths: '{count} ayda bir',
	},
	validation: {
		description: 'Kısa bir açıklama yaz.',
		date: 'Gelecekte olmayan bir tarih seç.',
		amountDecimals:
			'{digits, plural, =0 {Tutarı ondalık basamak olmadan gir.} one {En fazla # ondalık basamak.} other {En fazla # ondalık basamak.}}',
		amountTooLarge: 'Tutar en fazla {max} olabilir.',
		amountInvalid: '{zero} üzerinde bir tutar gir, örn. {example}.',
	},
	notices: {
		receiptUploadFailed: 'Fiş yüklenemedi. Tekrar dene veya kaldır.',
		draftBroken:
			'Bu taslak artık giderle eşleştirilemiyor. Asıl gideri yeniden aç veya taslağı sil.',
		draftBrokenKept:
			'Bu taslak artık giderle eşleştirilemiyor. Yazdıkların korunuyor; asıl gideri yeniden aç veya taslağı sil.',
		reloadFailed: 'Liste yeniden yüklenemedi. Birazdan tekrar dene.',
		conflict:
			'Bu gider bu arada değiştirildi. Listeyi yeniden yükle, sonra hangi sürümün doğru olduğuna karar ver.',
		templateUnavailable: 'Bu sabit gider şu anda kullanılamıyor. Sayfayı yenile ve tekrar dene.',
		saved: 'Gider kaydedildi.',
		updated: 'Gider güncellendi.',
		savedLent:
			'{count, plural, one {Kaydedildi. {name} için {amount} ödedin.} other {Kaydedildi. {count} kişi için {amount} ödedin.}}',
		savedOwe: 'Kaydedildi. Senin payın: {amount}.',
		savedOwn: 'Kaydedildi. Yalnızca senin için, bölüşülecek bir şey yok.',
		noMoneyMoved: 'Ödemeler uygulamanın dışında yapılır.',
		repeatSaved: 'Artık Sabit giderler altında da görünüyor.',
		repeatFailed: 'Gider kaydedildi ama Sabit giderlere eklenemedi. Oraya yeniden ekle.',
		keyUnavailableExpense: 'Gider güvenli biçimde gönderilemedi. Tekrar dene.',
		keyUnavailableRecurring: 'Sabit gider kaydı güvenli biçimde gönderilemedi. Tekrar dene.',
		keyUnavailableTemplate: 'Sabit gider güvenli biçimde kaydedilemedi. Tekrar dene.',
		recurringQueued:
			'Gider çevrimdışı kuyruğa alındı. Sabit gider ancak yeniden çevrimiçi olduğunda değişir.',
		recurringQueueBlocked:
			'Çevrimdışı depolama engellenmiş. Sabit gider kaydı kuyruğa alınamadı ve geri alındı.',
		recurringBooked: 'Sabit gider kaydedildi.',
		templateSavedOffline: 'Sabit gider bağlantı bekliyor.',
		templateGoneRemoved: 'Bu sabit gider artık yok.',
		templateUpdated: 'Sabit gider güncellendi.',
		templateSaved: 'Sabit gider kaydedildi.',
		queueBlockedDraft:
			'Çevrimdışı depolama engellenmiş. Taslağı açık tut ve daha sonra tekrar dene.',
		offlineDraftCleanupFailed:
			'Çevrimdışı kaydedildi ama eski taslak kaldırılamadı. Çevrimdışı kuyruğu kontrol et.',
		draftCleanupFailed: 'Kaydedildi ama eski çevrimdışı taslak kaldırılamadı.',
		queueEditAlreadySent: 'Kayıt zaten gönderildi. Listeyi kontrol et.',
	},
	errors: {
		withPeriod: '{subject}.',
		invalidRequest: 'İstek geçersiz.',
		splitSumMismatch: 'Tutarlar uyuşmuyor. Payların toplamı genel tutara tam olarak eşit olmalı.',
		paidByMustIncludeCaller: 'Başka biri adına gider eklersen kendi payın sıfırdan büyük olmalı.',
		notTemplateOwner:
			'Bu sabit gideri yalnızca oluşturan kişi veya bir ev yöneticisi değiştirebilir ya da silebilir.',
		recurringNotFound: 'Bu sabit gider artık yok. Giderleri yeniden yükle.',
		editedExpenseDeleted:
			'Asıl gider silindi. Kaydedilmemiş değişikliklerin taslakta duruyor; kopyalayabilir veya taslağı silebilirsin.',
		save: {
			subject: 'Gider kaydedilemedi',
			amountInvalid: 'Tutar geçersiz.',
			descriptionInvalid: 'Açıklama 1 ile {max} karakter arasında olmalı.',
			currencyInvalid: 'Para birimi geçersiz.',
			imageInvalid: 'Ek geçersiz.',
			imageRemoved: 'Ek kaldırıldı. Yeniden yükle.',
			expectedUpdatedAtInvalid: 'Listeyi yeniden yükle ve tekrar dene.',
			occurredAtInvalid: 'Gider tarihini kontrol et.',
			splitsDuplicateDebtor:
				'Bölüşümde bir kişi iki kez yer alıyor. Her kişi yalnızca bir kez bulunabilir.',
			notPayer: 'Bu gideri yalnızca ödeyen düzenleyebilir.',
			hasSettledShares:
				'Bir pay zaten ödendiği için tutar ve bölüşüm olduğu gibi kalır; açıklamayı, tarihi ve kategoriyi yine de değiştirebilirsin.',
			recurringPaused: 'Bu sabit gider duraklatılmış. Sabit giderler altından devam ettir.',
			recurringAdvanced:
				'Bu sabit gider bu vade için zaten kaydedildi. Giderleri yeniden yükle ve listeyi kontrol et.',
			recurringChanged:
				'Bu sabit gider bu arada değiştirildi. Liste yeniden yüklendi: tutarı ve bölüşümü kontrol et, sonra yeniden kaydet.',
			memberNotInWg: 'En az bir üye artık bu evde değil.',
			insertFailed: 'Gider listesini kontrol et ve tekrar dene.',
			splitInsertFailed:
				'Gider tam olarak kaydedilemedi: giderleri yeniden yükle ve bölüşümü kontrol et.',
			fetchFailed: 'Gider kaydedilmiş olabilir: giderleri yeniden yükle ve kaydı kontrol et.',
		},
		template: {
			subject: 'Sabit gider kaydedilemedi',
			memberNotInWg: 'Bu sabit giderdeki en az bir üye artık bu evde değil.',
			insertFailed: 'Listeyi kontrol et ve tekrar dene.',
			updateFailed: 'Sabit gider güncellenemedi: giderleri yeniden yükle ve kontrol et.',
			amountInvalid: 'Tutarı kontrol et.',
			descriptionInvalid: 'Bir açıklama yaz.',
			intervalInvalid: 'Geçerli bir aralık seç.',
			dueDateInvalid: 'Sonraki vade tarihini kontrol et.',
			changed:
				'Bu sabit gider az önce kullanıldı veya değiştirildi. Giderleri yeniden yükle ve tekrar düzenle.',
		},
		templateDelete: {
			subject: 'Sabit gider silinemedi',
			idInvalid: 'Bu sabit gider tanımlanamadı.',
			deleteFailed: 'Giderleri yeniden yükle ve hâlâ var olup olmadığını kontrol et.',
		},
		advance: {
			alreadyAdvanced:
				'Gider kaydedildi ama sabit gider zaten sonraki vadeye geçmişti. İki kez kaydedilip kaydedilmediğini kontrol et.',
			updateFailed:
				'Gider kaydedildi ama sabit gider sonraki vadeye geçirilemedi. Giderleri yeniden yükle ve sonraki vadeyi kontrol et.',
			generic:
				'Gider kaydedildi ama sabit gider sonraki vadeye geçirilemedi. Daha sonra yeniden kontrol et.',
		},
		split: {
			invalidShare: 'En az bir pay geçersiz. Geçerli bir tutar gir veya alanı boş bırak.',
			invalidWeight: 'En az bir kişi için 1 ile 9 arasında bir tam sayı gir.',
			empty: 'En az bir tutar gir.',
			noMembers: 'Payı olacak en az bir kişi seç.',
		},
	},
} satisfies Catalog<typeof de>;
