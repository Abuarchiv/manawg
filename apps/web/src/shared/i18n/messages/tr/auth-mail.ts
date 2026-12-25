import type { Catalog } from '../catalog';
import type de from '../de/auth-mail';

// Texts of the Supabase Auth mails. `i18n:generate` writes them into supabase/templates and the
// Compose files; `{token}`, `{email}` and `{newEmail}` are what Auth fills in.
export default {
	confirmButton: 'E-postayı onayla',
	linkHint: 'Bağlantı bir saat geçerlidir. Düğme çalışmazsa:',
	legalNotice: 'Yasal bildirim',
	privacyPolicy: 'Gizlilik politikası',
	confirmation: {
		preheaderCode: 'Hesap oluşturma kodun. Bir saat geçerlidir.',
		preheaderLink: 'Tek tıkla onayla, sonra giriş yapabilirsin.',
		kicker: 'Hesap oluştur',
		title: 'E-posta adresini onayla.',
		codeBodyBefore: 'Bu kodu uygulamaya girerek ',
		codeBodyAfter:
			' adresinin sana ait olduğunu onayla. Kod bir saat geçerlidir ve yalnızca bir kez kullanılabilir.',
		linkBodyBefore: 'Böylece ',
		linkBodyAfter: ' adresinin sana ait olduğunu anlarız. Ardından giriş yapabilirsin.',
		codeAlternative: 'Ya da bu kodu uygulamaya gir:',
		footer: 'Hesap oluşturmadın mı? Bu e-postayı dikkate alma, hiçbir şey olmaz.',
		subjectCode: '{token} hesap oluşturma kodun',
		subject: 'E-posta adresini onayla',
	},
	recovery: {
		preheader: 'Bağlantı bir saat geçerlidir.',
		kicker: 'Şifre',
		title: 'Yeni bir şifre belirle.',
		body: 'Bu hesap için yeni bir şifre istendi. Bağlantıyı kullanarak yeni şifreni belirle (en az 8 karakter).',
		button: 'Şifreyi sıfırla',
		footer: 'Bu isteği sen yapmadın mı? Bu e-postayı dikkate alma. Mevcut şifren geçerli kalır.',
		subject: 'Yeni bir şifre belirle',
	},
	magicLink: {
		preheader: 'Bir saat geçerlidir.',
		kicker: 'Giriş yap',
		title: 'Giriş kodun.',
		body: 'Bu kodu uygulamaya gir. Kod bir saat geçerlidir ve yalnızca bir kez kullanılabilir.',
		footer: 'Bu isteği sen yapmadın mı? Kodu kimseyle paylaşma. Hesabın güvende kalır.',
		subject: '{token} giriş kodun',
	},
	emailChange: {
		preheader: 'İki bağlantının da açılması gerekir, ardından yeni adres geçerli olur.',
		kicker: 'E-postayı değiştir',
		title: 'E-posta adresi değişikliğini onayla.',
		body: 'ManaWG e-posta adresin değiştirilmek üzere. Eski adres: {email}, yeni adres: {newEmail}. Güvenliğin için iki adrese de birer bağlantı gönderiyoruz; ikisi de açıldığında değişiklik uygulanır.',
		buttonHint: 'Düğme çalışmazsa:',
		footer: 'Değişiklik istemedin mi? Bu e-postayı dikkate alma, hiçbir şey olmaz.',
		subject: 'E-posta adresi değişikliğini onayla',
	},
	passwordChanged: {
		preheader: 'Bunu sen yaptıysan başka bir şey yapmana gerek yok.',
		kicker: 'Güvenlik',
		title: 'Şifren değiştirildi.',
		body: 'Bunu sen yaptıysan başka bir şey yapmana gerek yok. Yapmadıysan giriş sayfasındaki “Şifreni mi unuttun?” bağlantısıyla hemen yeni bir şifre belirle.',
		button: 'Bunu ben yapmadım',
		footer: 'Güvenlik bildirimlerini, diğer e-postaları kapatmış olsan bile her zaman göndeririz.',
		subject: 'Şifren değiştirildi',
	},
} satisfies Catalog<typeof de>;
