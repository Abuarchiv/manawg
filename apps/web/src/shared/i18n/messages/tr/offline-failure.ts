import type { Catalog } from '../catalog';
import type de from '../de/offline-failure';

export default {
	noConnection: {
		title: 'Bağlantı yok',
		detail: 'Yeniden çevrimiçi olduğunda gönderilecek.',
	},
	rateLimited: {
		title: 'Biraz bekle',
		detail: 'Aynı anda çok fazlaydı, birazdan yeniden denenecek.',
	},
	tooLarge: {
		title: 'Çok büyük',
		detail: 'Fotoğraf ya da metin çok büyük.',
	},
	accessMissing: {
		title: 'Erişim yok',
		detail: 'Şu anda bu eve erişimin yok.',
	},
	sessionExpired: {
		title: 'Oturum kapalı',
		detail: 'Giriş yap, ardından gönderilecek.',
	},
	targetGone: {
		title: 'Artık yok',
		detail: 'Bu kayıt evde artık yok.',
	},
	serverNotReady: {
		title: 'Şu anda ulaşılamıyor',
		detail: 'ManaWG’ye şu anda ulaşılamıyor, birazdan yeniden denenecek.',
	},
	syncFailed: {
		title: 'Gönderilmedi',
		detail: 'Olmadı, daha sonra yeniden denenecek.',
	},
	rejected: {
		title: 'Kabul edilmedi',
		detail: 'Kayıt bu haliyle kabul edilmedi.',
	},
	maintenance: {
		title: 'Bakım',
		detail: 'ManaWG bakımda, bakımdan sonra gönderilecek.',
	},
	memberInvalid: {
		title: 'Üyeliğin sona ermiş',
		detail: 'Artık bu evin üyesi değilsin.',
	},
	movedOut: {
		title: 'Evden ayrıldın',
		detail: 'Bu evde ayrılmış olarak kayıtlısın.',
	},
	memberInAction: {
		title: 'Biri evden ayrıldı',
		detail: 'Bu kayıttaki kişilerden biri artık evde değil.',
	},
	flatLinkInvalid: {
		title: 'Bağlantı geçersiz',
		detail: 'Bu evin bağlantısı artık geçerli değil.',
	},
	templateMissing: {
		title: 'Sabit gider silinmiş',
		detail: 'Bu sabit gider artık yok.',
	},
	recurringPaused: {
		title: 'Sabit gider duraklatılmış',
		detail: 'Bu sabit gider bu arada duraklatıldı.',
	},
	shoppingMissing: {
		title: 'Artık listede değil',
		detail: 'Bu artık alışveriş listesinde değil.',
	},
	templateChanged: {
		title: 'Sabit gider değişmiş',
		detail: 'Biri bu sabit gideri bu arada değiştirdi.',
	},
	shoppingChanged: {
		title: 'Ürün değişmiş',
		detail: 'Biri alışveriş listesinde bunu bu arada değiştirdi.',
	},
	choreChanged: {
		title: 'Görev değişmiş',
		detail: 'Görev çoktan tamamlandı ya da sıra başkasında.',
	},
	choreMissing: {
		title: 'Görev silinmiş',
		detail: 'Görev artık temizlik çizelgesinde değil.',
	},
	expenseChanged: {
		title: 'Gider değişmiş',
		detail: 'Biri gideri bu arada değiştirdi.',
	},
	expenseSettled: {
		title: 'Zaten ödendi',
		detail: 'Giderin bir kısmı zaten ödendi.',
	},
	recurringAdvanced: {
		title: 'Zaten eklenmiş',
		detail: 'Bu sabit gider giderlerde zaten var.',
	},
	expenseMissing: {
		title: 'Gider silinmiş',
		detail: 'Gider artık yok.',
	},
	splitMissing: {
		title: 'Pay silinmiş',
		detail: 'Pay artık yok.',
	},
	imageInvalid: {
		title: 'Fotoğrafı kontrol et',
		detail: 'Fotoğraf yüklenemiyor.',
	},
	amountInvalid: {
		title: 'Tutarı kontrol et',
		detail: 'Tutar doğru değil.',
	},
	currencyInvalid: {
		title: 'Para birimini kontrol et',
		detail: 'Giderlerde yalnızca avro kullanılabilir.',
	},
	splitsInvalid: {
		title: 'Bölüşümü kontrol et',
		detail: 'Bölüşüm tutarla uyuşmuyor.',
	},
	entryInvalid: {
		title: 'Kaydı kontrol et',
		detail: 'Kayıtta bir şey eksik ya da yanlış.',
	},
	kindInvalid: {
		title: 'Kategoriyi kontrol et',
		detail: 'Panoda bu kategori yok.',
	},
	sourceInvalid: {
		title: 'Bağlantıyı kontrol et',
		detail: 'Gönderideki bağlantı artık geçerli değil.',
	},
	quantityInvalid: {
		title: 'Miktarı kontrol et',
		detail: 'Miktar çok uzun.',
	},
	dateInvalid: {
		title: 'Tarihi kontrol et',
		detail: 'Tarih doğru değil.',
	},
	absenceOverlaps: {
		title: 'Zaten evde değil',
		detail: 'Bu kişinin o tarihlerde zaten bir evde olmama kaydı var.',
	},
	actionInvalid: {
		title: 'Kaydı kontrol et',
		detail: 'Kayıt uygulamanın yeni sürümüne uymuyor, lütfen yeniden ekle.',
	},
	targetInvalid: {
		title: 'Kaydı kontrol et',
		detail: 'Bunun ait olduğu kayıt bulunamadı.',
	},
	statusInvalid: {
		title: 'Durumu kontrol et',
		detail: 'İşaretleme yapılamadı.',
	},
	intervalInvalid: {
		title: 'Aralığı kontrol et',
		detail: 'Tarihler arasındaki süre doğru değil.',
	},
	reasonInvalid: {
		title: 'Nedeni kontrol et',
		detail: 'Neden çok uzun.',
	},
	choreIncomplete: {
		title: 'Belki zaten tamamlandı',
		detail: 'Görev zaten işaretlenmiş olabilir, temizlik çizelgesine bak.',
	},
	expenseIncomplete: {
		title: 'Belki zaten kaydedildi',
		detail: 'Gider zaten kaydedilmiş olabilir, giderlere bak.',
	},
	saveUnconfirmed: {
		title: 'Belki zaten kaydedildi',
		detail: 'Kayıt zaten kaydedilmiş olabilir, evde kontrol et.',
	},
	removeUnconfirmed: {
		title: 'Belki zaten silindi',
		detail: 'Kayıt zaten silinmiş olabilir, evde kontrol et.',
	},
	updateUnconfirmed: {
		title: 'Belki zaten değiştirildi',
		detail: 'Değişiklik zaten kaydedilmiş olabilir, evde kontrol et.',
	},
} satisfies Catalog<typeof de>;
