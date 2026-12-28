import type { Catalog } from '../catalog';
import type de from '../de/expenses-form';

export default {
	title: {
		editTemplate: 'Edit fixed cost',
		editQueuedTemplate: 'Edit queued fixed cost',
		editQueuedExpense: 'Edit queued expense',
		edit: 'Edit expense',
		add: 'New expense',
	},
	submit: {
		saveTemplate: 'Save fixed cost',
		saveTemplateAria: 'Save fixed cost',
		saveAsExpense: 'Save as expense',
		save: 'Save expense',
		saveAria: 'Save expense',
	},
	fields: {
		description: 'Description',
		descriptionPlaceholder: 'e.g. Weekly shop',
		amount: 'Amount',
		category: 'Category',
		date: 'Date',
		paidBy: 'Paid by',
		yourShare: 'Your share',
		dateMissing: 'Choose a date',
		you: 'You',
		payerYou: '{name} (you)',
		payerLocked: 'This cannot be changed later.',
	},
	actions: {
		loadServer: 'Load server version',
		keepDraft: 'Keep my draft',
	},
	draft: {
		replaceTitle: 'Discard draft?',
		replaceBody:
			'Your unsaved entries will be replaced by “{description}”. Expenses already saved stay.',
		replaceKeep: 'Keep draft',
		replaceDiscard: 'Discard draft',
		closeTitle: 'Keep what you entered?',
		closeBody: 'You can carry on later.',
		closeContinue: 'Back to the expense',
		closeDiscard: 'Discard',
		closeKeep: 'Keep for later',
		existingKept: 'Your existing draft is kept.',
		replaceWith: 'Discard draft and use “{description}”',
		kept: 'Draft, not saved yet',
		clear: 'Clear',
		notSynced: 'Not synced yet. The change is sent once you are online.',
	},
	split: {
		alone:
			'You are still on your own. This expense counts only for you, and you can change it later.',
		toggleAria: 'Split',
		equal: 'Equally',
		equalAria: 'Split: equally',
		manual: 'Manually',
		manualAria: 'Split: manually',
		shares: 'Shares',
		sharesAria: 'Split: by shares',
		weightAria: '{self, select, yes {You, your weight} other {Weight of {name}}}, 1 to 9',
		weightHint: 'Give each person a weight from 1 to 9. Leave empty for no share.',
		lockedHint: 'Shares of people who moved out stay as they are. The others split the rest.',
		movedOut: '(moved out)',
		shareAria:
			'{self, select, yes {You, your share} other {Share of {name}}} in {currency, select, EUR {euros} other {{currency}}}',
		shareAriaMovedOut:
			'Share of {name} in {currency, select, EUR {euros} other {{currency}}}, moved out. Share stays unchanged.',
		zeroHint: 'Leave empty or enter {zero} for no share.',
		settledShareLocked:
			'{name}’s share of {previous} is already paid{removed, select, yes {} other {, it would now be {next}}}. Remove the tick next to {name} in the expense first.',
		participantsAria: 'People involved',
		distribute: 'Split the rest',
	},
	extras: {
		addReceipt: 'Add',
		attached: 'Attached',
		receipt: 'Receipt',
		repeat: 'Repeat',
		never: 'Never',
		repeatHint: 'Adds itself again on {date} and is then listed under Fixed costs.',
		readReceipt: 'Read amount from receipt',
		readingReceipt: 'Reading receipt …',
		receiptFound: 'Found: {details}',
		receiptApply: 'Apply',
		receiptNothing: 'No amount found on the receipt.',
		receiptMatches: 'The amount already matches.',
	},
	duplicate: {
		hint: 'Already entered? {day}, paid by {name}: “{title}”',
	},
	blocked: {
		settledShare: '{name}’s share is already paid.',
		amount: 'The amount is not right yet.',
		open: '{amount} left',
		tooMuch: '{amount} too much',
		ownShare: 'Without a share of yours, only {payer} can enter this.',
		uploading: 'The receipt is still loading.',
	},
	intervals: {
		monthly: 'monthly',
		quarterly: 'quarterly',
		halfYearly: 'every six months',
		yearly: 'yearly',
		everyMonths: 'every {count} months',
	},
	validation: {
		description: 'Enter a short description.',
		date: 'Choose a date that is not in the future.',
		amountDecimals:
			'{digits, plural, =0 {Enter the amount without decimal places.} one {At most # decimal place.} other {At most # decimal places.}}',
		amountTooLarge: 'The amount can be at most {max}.',
		amountInvalid: 'Enter an amount above {zero}, for example {example}.',
	},
	notices: {
		receiptUploadFailed: 'The receipt could not be uploaded. Try again or remove it.',
		draftBroken:
			'This draft can no longer be matched to its expense. Open the original expense again or discard the draft.',
		draftBrokenKept:
			'This draft can no longer be matched to its expense. Your entries are kept; open the original expense again or discard the draft.',
		reloadFailed: 'The list could not be reloaded. Try again in a moment.',
		conflict:
			'This expense has been changed in the meantime. Reload the list, then decide which version is right.',
		templateUnavailable:
			'This fixed cost is not available right now. Refresh the page and try again.',
		saved: 'Expense saved.',
		updated: 'Expense updated.',
		savedLent:
			'{count, plural, one {Saved. You covered {amount} for {name}.} other {Saved. You covered {amount} for {count} people.}}',
		savedOwe: 'Saved. Your share: {amount}.',
		savedOwn: 'Saved. Just for you, nothing to split.',
		noMoneyMoved: 'Payments happen outside the app.',
		repeatSaved: 'It is now under Fixed costs too.',
		repeatFailed: 'The expense is saved, but not under Fixed costs. Add it there once more.',
		keyUnavailableExpense: 'The expense could not be sent reliably. Try again.',
		keyUnavailableRecurring: 'The fixed-cost expense could not be sent reliably. Try again.',
		keyUnavailableTemplate: 'The fixed cost could not be saved reliably. Try again.',
		recurringQueued:
			'Expense queued offline. The fixed cost only changes once you are back online.',
		recurringQueueBlocked:
			'Offline storage is blocked. The fixed-cost expense could not be queued and was rolled back.',
		recurringBooked: 'Fixed-cost expense recorded.',
		templateSavedOffline: 'The fixed cost is waiting for a connection.',
		templateGoneRemoved: 'This fixed cost no longer exists.',
		templateUpdated: 'Fixed cost updated.',
		templateSaved: 'Fixed cost saved.',
		queueBlockedDraft: 'Offline storage is blocked. Keep the draft open and try again later.',
		offlineDraftCleanupFailed:
			'Saved offline, but the old draft could not be removed. Check the offline queue.',
		draftCleanupFailed: 'Saved, but the old offline draft could not be removed.',
		queueEditAlreadySent: 'The entry has already been sent. Check the list.',
	},
	errors: {
		withPeriod: '{subject}.',
		invalidRequest: 'The request was not valid.',
		splitSumMismatch: 'The amounts do not add up. The shares must match the total exactly.',
		paidByMustIncludeCaller:
			'If you add an expense for someone else, your own share must be more than zero.',
		notTemplateOwner:
			'Only the person who created this fixed cost or a flat admin can change or delete it.',
		recurringNotFound: 'This fixed cost no longer exists. Reload the expenses.',
		editedExpenseDeleted:
			'The original expense was deleted. Your unsaved changes stay in the draft; you can copy them or discard the draft.',
		save: {
			subject: 'The expense could not be saved',
			amountInvalid: 'The amount is not valid.',
			descriptionInvalid: 'The description must be 1 to {max} characters.',
			currencyInvalid: 'The currency is not valid.',
			imageInvalid: 'The attachment is not valid.',
			imageRemoved: 'The attachment was removed. Upload it again.',
			expectedUpdatedAtInvalid: 'Reload the list and try again.',
			occurredAtInvalid: 'Check the expense date.',
			splitsDuplicateDebtor: 'The split lists a person twice. Each person can appear only once.',
			notPayer: 'Only the payer can edit this expense.',
			hasSettledShares:
				'A share is already paid, so the amount and split stay as they are; you can still change the description, date and category.',
			recurringPaused: 'This fixed cost is paused. Resume it under Fixed costs.',
			recurringAdvanced:
				'This fixed cost was already recorded for this due date. Reload the expenses and check the list.',
			recurringChanged:
				'This fixed cost has been changed in the meantime. The list has been reloaded: check the amount and split, then record it again.',
			memberNotInWg: 'At least one member is no longer in this flat.',
			insertFailed: 'Check the expense list and try again.',
			splitInsertFailed:
				'The expense could not be saved completely: reload the expenses and check the split.',
			fetchFailed: 'The expense may have been saved: reload the expenses and check the entry.',
		},
		template: {
			subject: 'The fixed cost could not be saved',
			memberNotInWg: 'At least one member of this fixed cost is no longer in this flat.',
			insertFailed: 'Check the list and try again.',
			updateFailed: 'The fixed cost could not be updated: reload the expenses and check it.',
			amountInvalid: 'Check the amount.',
			descriptionInvalid: 'Enter a description.',
			intervalInvalid: 'Choose a valid interval.',
			dueDateInvalid: 'Check the next due date.',
			changed:
				'This fixed cost has just been used or changed. Reload the expenses and edit it again.',
		},
		templateDelete: {
			subject: 'The fixed cost could not be deleted',
			idInvalid: 'This fixed cost could not be identified.',
			deleteFailed: 'Reload the expenses and check whether it still exists.',
		},
		advance: {
			alreadyAdvanced:
				'The expense was recorded, but the fixed cost had already moved to the next due date. Check whether it was recorded twice.',
			updateFailed:
				'The expense was recorded, but the fixed cost could not be moved to the next due date. Reload the expenses and check the next due date.',
			generic:
				'The expense was recorded, but the fixed cost could not be moved to the next due date. Check it again later.',
		},
		split: {
			invalidShare:
				'At least one share is not valid. Enter a valid amount or leave the field empty.',
			invalidWeight: 'Enter a whole number from 1 to 9 for at least one person.',
			empty: 'Enter at least one amount.',
			noMembers: 'Choose at least one person involved.',
		},
	},
} satisfies Catalog<typeof de>;
