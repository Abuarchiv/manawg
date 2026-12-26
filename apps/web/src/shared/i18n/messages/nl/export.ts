import type { Catalog } from '../catalog';
import type de from '../de/export';

export default {
	shoppingStatus: { bought: 'gekocht', open: 'open' },
} satisfies Catalog<typeof de>;
