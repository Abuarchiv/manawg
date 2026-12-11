import type { Catalog } from '../catalog';
import type de from '../de/common';

export default {
	skipToContent: 'Skip to main content',
	loading: 'Loading…',
	opensInNewTab: '{label} (opens in a new tab)',
	unknownPerson: 'Unknown',
	errors: {
		withSubject: '{subject}: {detail}',
		network: 'Check your connection and try again.',
		retry: 'Try again in a moment.',
		rateLimited: 'Too many requests. Wait a moment, then try again.',
		readOnly: 'The app is in maintenance and read-only right now. Try again later.',
		maintenance: 'The app is in maintenance right now. Try again later.',
		sessionExpired: 'Your session has expired. Sign in again.',
		signInAgain: 'Sign in again.',
		wgUnavailable: 'Open the flat again using the current link.',
		invalidShareCode: 'The flat code is not valid.',
		authInvalidated: 'Join the flat again.',
		queryTooLong: 'The search term is too long.',
	},
	notificationWarning: {
		failed: 'Saved. Not all push notifications could be sent.',
		unknown: 'Saved. Push delivery could not be confirmed.',
	},
	loadError: {
		withoutDetail: '{lead}.',
		withDetail: '{lead}. {detail}',
		lead: {
			expenses: 'Expenses could not be loaded',
		},
	},
	time: {
		unknown: 'Time unknown',
		justNow: 'just now',
		minutesAgo: '{count} min ago',
		hoursAgo: '{count} h ago',
		yesterday: 'yesterday',
		daysAgo: '{count, plural, one {# day} other {# days}} ago',
		minutesAhead: 'in {count} min',
		hoursAhead: 'in {count} h',
		tomorrow: 'tomorrow',
		daysAhead: 'in {count, plural, one {# day} other {# days}}',
		date: '{date}',
		thisWeek: 'This week',
		lastWeek: 'Last week',
		weekOf: 'Week of {date}',
	},
} satisfies Catalog<typeof de>;
