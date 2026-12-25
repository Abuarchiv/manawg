import type { Catalog } from '../catalog';
import type de from '../de/export';

export default {
	shoppingStatus: { bought: 'kupione', open: 'do kupienia' },
} satisfies Catalog<typeof de>;
