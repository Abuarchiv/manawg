import type { Catalog } from '../catalog';
import type de from '../de/export';

export default {
	shoppingStatus: { bought: 'comprado', open: 'por comprar' },
} satisfies Catalog<typeof de>;
