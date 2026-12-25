import type { Catalog } from '../catalog';
import type de from '../de/export';

export default {
	shoppingStatus: { bought: 'acheté', open: 'à acheter' },
} satisfies Catalog<typeof de>;
