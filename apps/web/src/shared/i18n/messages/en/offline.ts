import type { Catalog } from '../catalog';
import type de from '../de/offline';
import failure from './offline-failure';

export default {
	failure,
	state: {
		reviewRequired: 'The entry may already be saved, but your last change is not.',
		replayExpired: 'The entry may already be saved, check in the flat.',
		invalidActionTime: 'The entry may already be saved, check in the flat.',
		serverCheck: '{detail}',
		imageMissing: 'The photo is no longer on this device.',
		imageRemoved: 'The photo for this no longer exists.',
		recurringAdvance: 'The expense is saved, the next date of the fixed cost is not yet.',
		reauth: 'Sign in and it will be sent.',
		idempotency: 'That did not work yet, it will be tried again later.',
	},
	copy: {
		queueCount:
			'{count, plural, =0 {Everything sent.} one {# change waiting.} other {# changes waiting.}}',
		synced: '{count, plural, one {# change sent.} other {# changes sent.}}',
		remaining: '{count, plural, one {# change still waiting.} other {# changes still waiting.}}',
		syncedAndRemaining: '{synced} {remaining}',
		syncedOffline: '{count, plural, one {# change sent.} other {# changes sent.}}',
		replayUnsupported:
			'This browser cannot send anything from here. Open ManaWG over https in a current browser.',
		nothingLeft: 'Everything sent.',
		nothingSynced: 'Nothing sent yet, everything stays saved.',
		syncNotStarted: 'That did not work, everything stays saved.',
	},
	summary: {
		verbatim: '{text}',
		shopping: { title: 'Shopping list', fallback: 'New item', itemFallback: 'Item' },
		shoppingUpdate: '{bought, select, yes {Tick off {name}} other {Put {name} back on the list}}',
		announcement: { title: 'Noticeboard', fallback: 'New post' },
		absence: { title: 'Cleaning rota', detail: 'Time away' },
		chore: { title: 'Cleaning rota', fallback: 'New task' },
		choreComplete: { title: 'Cleaning rota', detail: 'Tick off task' },
		expense: { title: 'Expenses', fallback: 'New expense' },
		expenseUpdate: { title: 'Changed expense', fallback: 'Expense' },
		recurring: { title: 'Fixed costs', fallback: 'New fixed cost' },
		recurringAdvance: { title: 'Fixed costs', detail: 'Next date' },
	},
	risk: {
		stale: {
			title: 'Check before sending',
			detail: 'Check the entry before you send it again.',
		},
		shoppingUpdate: {
			title: 'Check status',
			detail: 'Check whether someone else has changed the shopping item in the meantime.',
		},
		announcement: {
			title: 'Check noticeboard',
			detail: 'Check whether the content, category or status is out of date.',
		},
		absence: {
			title: 'Check time away',
			detail: 'Check whether the period or the cleaning rota has changed.',
		},
		chore: {
			title: 'Check cleaning rota',
			detail: 'Check whether the task, interval or assignment has changed.',
		},
		choreComplete: {
			title: 'Possible conflict',
			detail: 'Check whether the task has already been completed or reassigned.',
		},
		expense: {
			title: 'Check split',
			detail: 'If members or amounts have changed, edit the expense before sending.',
		},
		expenseUpdate: {
			title: 'Check version',
			detail: 'The expense is only updated if it has not changed since you edited it.',
		},
		recurring: {
			title: 'Check fixed costs',
			detail: 'Check the due date and split before the template is sent.',
		},
		recurringAdvance: {
			title: 'Check fixed costs',
			detail: 'Check whether the template has already been advanced.',
		},
		timeUnclear: {
			title: 'Check time',
			detail: 'The saved time is unclear. Check the entry before sending again.',
		},
		timeFuture: {
			title: 'Check time',
			detail: 'The saved time is in the future. Check the entry before sending.',
		},
	},
	conflict: {
		unknownDate: 'Date unknown',
		templateExists:
			'The same fixed-cost template already exists. Its next due date is {date}. Check before sending whether this would be a duplicate.',
		advanceSame:
			'The server template is still on the expected due date, {expected}. You can send the offline action.',
		advanceMoved:
			'The server template is now on {server} instead of {expected}. Check before sending whether the due date has already been recorded.',
	},
	queue: {
		title: 'Not sent',
		waiting: 'Will be sent once you are back online.',
		meta: '{place}, {time}',
		send: 'Send now',
		edit: 'Edit',
		editLabel: 'Edit: {name}',
		look: 'Have a look',
		lookLabel: '{name}: have a look in the flat',
		withoutPhoto: 'Send without photo',
		withoutPhotoLabel: '{name}: send without photo',
		discard: 'Discard',
		discardLabel: 'Discard: {name}',
		discardTitle: 'Discard entry?',
		discardBody: '“{name}” was not sent and will be gone.',
		keep: 'Keep',
		draftExists: 'There is something unfinished in the form. Save or discard it first.',
		storageBlocked: 'Your browser does not allow saving right now.',
	},
} satisfies Catalog<typeof de>;
