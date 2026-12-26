import type { Catalog } from '../catalog';
import type de from '../de/offline';
import failure from './offline-failure';

export default {
	failure,
	state: {
		reviewRequired: 'Kayıt zaten kaydedilmiş olabilir ama son değişikliğin kaydedilmedi.',
		replayExpired: 'Kayıt zaten kaydedilmiş olabilir, evde kontrol et.',
		invalidActionTime: 'Kayıt zaten kaydedilmiş olabilir, evde kontrol et.',
		serverCheck: '{detail}',
		imageMissing: 'Fotoğraf artık bu cihazda değil.',
		imageRemoved: 'Buna ait fotoğraf artık yok.',
		recurringAdvance: 'Gider kaydedildi, sabit giderin sonraki tarihi henüz kaydedilmedi.',
		reauth: 'Giriş yap, ardından gönderilecek.',
		idempotency: 'Henüz olmadı, daha sonra yeniden denenecek.',
	},
	copy: {
		synced: '{count, plural, one {# değişiklik gönderildi.} other {# değişiklik gönderildi.}}',
		remaining:
			'{count, plural, one {# değişiklik hâlâ bekliyor.} other {# değişiklik hâlâ bekliyor.}}',
		syncedAndRemaining: '{synced} {remaining}',
		syncedOffline:
			'{count, plural, one {# değişiklik gönderildi.} other {# değişiklik gönderildi.}}',
		replayUnsupported:
			'Bu tarayıcı buradan hiçbir şey gönderemiyor. ManaWG’yi güncel bir tarayıcıda https üzerinden aç.',
		nothingLeft: 'Her şey gönderildi.',
		nothingSynced: 'Henüz bir şey gönderilmedi, her şey kayıtlı duruyor.',
		syncNotStarted: 'Olmadı, her şey kayıtlı duruyor.',
	},
	summary: {
		verbatim: '{text}',
		shopping: { title: 'Alışveriş listesi', fallback: 'Yeni ürün', itemFallback: 'Ürün' },
		shoppingUpdate: '{bought, select, yes {İşaretle: {name}} other {Listeye geri ekle: {name}}}',
		announcement: { title: 'Pano', fallback: 'Yeni gönderi' },
		absence: { title: 'Temizlik çizelgesi', detail: 'Evde olmama' },
		chore: { title: 'Temizlik çizelgesi', fallback: 'Yeni görev' },
		choreComplete: { title: 'Temizlik çizelgesi', detail: 'Görevi işaretle' },
		expense: { title: 'Giderler', fallback: 'Yeni gider' },
		expenseUpdate: { title: 'Değiştirilen gider', fallback: 'Gider' },
		recurring: { title: 'Sabit giderler', fallback: 'Yeni sabit gider' },
		recurringAdvance: { title: 'Sabit giderler', detail: 'Sonraki tarih' },
	},
	queue: {
		title: 'Gönderilmedi',
		waiting: 'Yeniden çevrimiçi olduğunda gönderilecek.',
		meta: '{place}, {time}',
		send: 'Şimdi gönder',
		edit: 'Düzenle',
		editLabel: 'Düzenle: {name}',
		look: 'Kontrol et',
		lookLabel: '{name}: evde kontrol et',
		withoutPhoto: 'Fotoğrafsız gönder',
		withoutPhotoLabel: '{name}: Fotoğrafsız gönder',
		discard: 'Sil',
		discardLabel: 'Sil: {name}',
		discardTitle: 'Kayıt silinsin mi?',
		discardBody: '“{name}” gönderilmedi ve kaybolacak.',
		keep: 'Sakla',
		draftExists: 'Formda yarım kalmış bir şey var. Önce onu kaydet ya da sil.',
		storageBlocked: 'Tarayıcın şu anda kaydetmeye izin vermiyor.',
	},
} satisfies Catalog<typeof de>;
