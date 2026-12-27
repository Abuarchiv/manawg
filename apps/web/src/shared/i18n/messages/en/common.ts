import type { Catalog } from '../catalog';
import type de from '../de/common';
import standalone from './standalone';

export default {
	skipToContent: 'Skip to main content',
	loading: 'Loading…',
	reload: 'Reload',
	opensInNewTab: '{label} (opens in a new tab)',
	more: '{count, number} more',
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
	form: {
		missing: {
			title: 'Title missing.',
			text: 'Text missing.',
			name: 'Name missing.',
			days: 'Dates missing.',
			amount: 'Amount missing.',
			description: 'Description missing.',
			amountDescription: 'Amount and description missing.',
			split: 'The split does not add up yet.',
		},
		saving: 'Saving…',
	},
	time: {
		unknown: standalone.time.unknownTime,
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
		todayDate: 'Today, {date}',
		tomorrowDate: 'Tomorrow, {date}',
		yesterdayDate: 'Yesterday, {date}',
		thisWeek: 'This week',
		lastWeek: 'Last week',
		weekOf: 'Week of {date}',
	},
} satisfies Catalog<typeof de>;
