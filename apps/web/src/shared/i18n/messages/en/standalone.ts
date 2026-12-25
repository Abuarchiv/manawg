import type { Catalog } from '../catalog';
import type de from '../de/standalone';

export default {
	errorPage: {
		somethingWrong: 'Something went wrong',
		tryAgain: 'Try again',
		toHome: 'Go to home page',
		report: 'Report a problem by email',
		reloadHint: 'Please reload the page.',
	},
	time: {
		unknownDate: 'Date unknown',
		unknownTime: 'Time unknown',
		rangeTo: 'to',
	},
	push: {
		unreadable: 'The notification could not be read.',
	},
} satisfies Catalog<typeof de>;
