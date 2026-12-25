import type { Catalog } from '../catalog';
import type de from '../de/export';

export default {
	shoppingStatus: { bought: 'alındı', open: 'açık' },
} satisfies Catalog<typeof de>;
