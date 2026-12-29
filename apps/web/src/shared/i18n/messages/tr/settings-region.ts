import type { Catalog } from '../catalog';
import type de from '../de/settings-region';

export default {
	currency: {
		label: 'Para birimi',
		note: 'Daha önce girilen tutarlar ve sabit giderler kendi para biriminde kalır.',
		saved: 'Para birimi kaydedildi.',
		adminOnly: 'Para birimini yalnızca yönetici değiştirebilir.',
		errors: {
			subject: 'Para birimi kaydedilemedi',
		},
	},
	timeZone: {
		label: 'Saat dilimi',
		note: 'Bugün neyin sırası olduğunu ve hatırlatmaların ne zaman geleceğini belirler.',
		saved: 'Saat dilimi kaydedildi.',
		adminOnly: 'Saat dilimini yalnızca yönetici değiştirebilir.',
		errors: {
			subject: 'Saat dilimi kaydedilemedi',
		},
	},
} satisfies Catalog<typeof de>;
