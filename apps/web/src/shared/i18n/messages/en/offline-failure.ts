import type { Catalog } from '../catalog';
import type de from '../de/offline-failure';

export default {
	noConnection: {
		title: 'No connection',
		detail: 'It will be sent once you are back online.',
	},
	rateLimited: {
		title: 'Wait a moment',
		detail: 'That was too much at once, it will be tried again in a moment.',
	},
	tooLarge: {
		title: 'Too large',
		detail: 'The photo or the text is too large.',
	},
	accessMissing: {
		title: 'No access',
		detail: 'You have no access to this flat right now.',
	},
	sessionExpired: {
		title: 'Signed out',
		detail: 'Sign in and it will be sent.',
	},
	targetGone: {
		title: 'No longer there',
		detail: 'This entry no longer exists in the flat.',
	},
	serverNotReady: {
		title: 'Unreachable right now',
		detail: 'ManaWG is unreachable right now, it will be tried again in a moment.',
	},
	syncFailed: {
		title: 'Not sent',
		detail: 'That did not work, it will be tried again later.',
	},
	rejected: {
		title: 'Not accepted',
		detail: 'The entry was not accepted like this.',
	},
	maintenance: {
		title: 'Maintenance',
		detail: 'ManaWG is under maintenance, it will be sent afterwards.',
	},
	memberInvalid: {
		title: 'No longer in the flat',
		detail: 'You are no longer in this flat.',
	},
	movedOut: {
		title: 'Moved out',
		detail: 'You are listed as moved out in this flat.',
	},
	memberInAction: {
		title: 'Someone moved out',
		detail: 'Someone in this entry is no longer in the flat.',
	},
	flatLinkInvalid: {
		title: 'Link no longer valid',
		detail: 'The link to this flat is no longer valid.',
	},
	templateMissing: {
		title: 'Fixed cost deleted',
		detail: 'This fixed cost no longer exists.',
	},
	recurringPaused: {
		title: 'Fixed cost paused',
		detail: 'This fixed cost has been paused in the meantime.',
	},
	shoppingMissing: {
		title: 'No longer on the list',
		detail: 'This is no longer on the shopping list.',
	},
	templateChanged: {
		title: 'Fixed cost changed',
		detail: 'Someone has changed this fixed cost in the meantime.',
	},
	shoppingChanged: {
		title: 'Item changed',
		detail: 'Someone has changed this on the shopping list in the meantime.',
	},
	choreChanged: {
		title: 'Task changed',
		detail: 'The task is done by now or someone else’s turn.',
	},
	choreMissing: {
		title: 'Task deleted',
		detail: 'The task is no longer in the cleaning rota.',
	},
	expenseChanged: {
		title: 'Expense changed',
		detail: 'Someone has changed the expense in the meantime.',
	},
	expenseSettled: {
		title: 'Already settled',
		detail: 'Part of the expense is already settled.',
	},
	recurringAdvanced: {
		title: 'Already added',
		detail: 'This fixed cost is already in the expenses.',
	},
	expenseMissing: {
		title: 'Expense deleted',
		detail: 'The expense no longer exists.',
	},
	splitMissing: {
		title: 'Share deleted',
		detail: 'The share no longer exists.',
	},
	imageInvalid: {
		title: 'Check the photo',
		detail: 'The photo cannot be uploaded.',
	},
	amountInvalid: {
		title: 'Check the amount',
		detail: 'The amount is not right.',
	},
	currencyInvalid: {
		title: 'Check the currency',
		detail: 'This currency cannot be used here.',
	},
	splitsInvalid: {
		title: 'Check the split',
		detail: 'The split does not match the amount.',
	},
	entryInvalid: {
		title: 'Check the entry',
		detail: 'Something in the entry is missing or not right.',
	},
	kindInvalid: {
		title: 'Check the category',
		detail: 'The noticeboard does not have this category.',
	},
	sourceInvalid: {
		title: 'Check the link',
		detail: 'The link in the post is no longer valid.',
	},
	quantityInvalid: {
		title: 'Check the quantity',
		detail: 'The quantity is too long.',
	},
	dateInvalid: {
		title: 'Check the date',
		detail: 'The date is not right.',
	},
	absenceOverlaps: {
		title: 'Already away',
		detail: 'This person is already down as away at that time.',
	},
	actionInvalid: {
		title: 'Check the entry',
		detail: 'The entry does not fit the new app version, please add it again.',
	},
	targetInvalid: {
		title: 'Check the entry',
		detail: 'The entry it belongs to was not found.',
	},
	statusInvalid: {
		title: 'Check the status',
		detail: 'Ticking it off did not work.',
	},
	intervalInvalid: {
		title: 'Check the interval',
		detail: 'The time between the dates is not right.',
	},
	reasonInvalid: {
		title: 'Check the reason',
		detail: 'The reason is too long.',
	},
	choreIncomplete: {
		title: 'Maybe already done',
		detail: 'The task may already be ticked off, check the cleaning rota.',
	},
	expenseIncomplete: {
		title: 'Maybe already saved',
		detail: 'The expense may already be saved, check the expenses.',
	},
	saveUnconfirmed: {
		title: 'Maybe already saved',
		detail: 'The entry may already be saved, check in the flat.',
	},
	removeUnconfirmed: {
		title: 'Maybe already deleted',
		detail: 'The entry may already be deleted, check in the flat.',
	},
	updateUnconfirmed: {
		title: 'Maybe already changed',
		detail: 'The change may already be saved, check in the flat.',
	},
} satisfies Catalog<typeof de>;
