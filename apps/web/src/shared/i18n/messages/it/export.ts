import type { Catalog } from '../catalog';
import type de from '../de/export';

export default {
	shoppingStatus: { bought: 'comprato', open: 'da comprare' },
} satisfies Catalog<typeof de>;
