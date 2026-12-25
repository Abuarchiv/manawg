import type { Catalog } from '../catalog';
import type de from '../de/mail';

export default {
	shell: {
		linkFallback: 'If the button does not work: {url}',
		legalNotice: 'Legal notice',
		privacy: 'Privacy policy',
		changeSettings: 'Change settings',
		unsubscribe: 'Unsubscribe',
	},
	welcome: {
		subject: 'Welcome to ManaWG',
		preheader: 'Three steps, then your flat is up and running.',
		title: 'Your account is ready.',
		intro:
			'{named, select, yes {Hello {firstName}. } other {}}ManaWG keeps expenses, the cleaning rota, shopping and events for everyone in the flat in one place.',
		stepCreate: 'Create a flat or join with an invitation',
		stepInvite: 'Invite your flatmates',
		stepFirstExpense: 'Add the first expense',
		button: 'Set up your flat',
		footer: 'You are receiving this email because you created a ManaWG account.',
	},
	invitation: {
		subject: '{inviter} has invited you to join {wgName}',
		title: '{inviter} has invited you to join {wgName}.',
		eyebrow: 'Invitation',
		preheader:
			'{count, plural, one {One person is already a member.} other {# people are already members.}}',
		captionOne: '{name} is already a member.',
		captionMany: '{names} are already members.',
		captionMore: '{names} and {count} more are already members.',
		button: 'Accept invitation',
		footer:
			'The link is valid for {days, plural, one {# day} other {# days}}. {inviter} entered your address. We do not store it beyond this email.',
	},
	reminder: {
		subject: '{amount} to {creditor}, still open',
		title: 'Still open to {creditor}.',
		amountLabel: 'Open amount',
		age: '{days, plural, =0 {Open since today.} one {Open for one day.} other {Open for # days.}}',
		netted:
			'The newest items. Payments and expenses going the other way are already offset against the amount above.',
		oneClick:
			'Once you have paid, record the payment in the app. {creditor} sees it there straight away.',
		button: 'Open expenses',
		footer:
			'Reminders come at most once every two days from the same person, and only if you have turned them on.',
	},
	secondMember: {
		subject: '{name} now lives with you in {wgName}',
		preheader: 'There are two of you now.',
		title: '{name} now lives with you in {wgName}.',
		body: 'From now on you can manage expenses, the cleaning plan and shopping together.',
		button: 'Open flat',
		footer: 'This email comes only once, when a second person joins your flat.',
	},
	soloInvite: {
		subject: 'Still on your own in {wgName}',
		preheader: 'One link and your flatmates are in.',
		eyebrow: 'Invite',
		title: 'You are still on your own in {wgName}.',
		body: 'Share the invitation link from the app by WhatsApp, Signal or email, and everyone adds their own expenses.',
		button: 'Invite flatmates',
		footer: 'This email comes only once, a day after you created the flat.',
	},
	soloInviteFollowUp: {
		subject: '{wgName} is still waiting for your flatmates',
		preheader: 'One tap opens WhatsApp with the invitation ready.',
		title: 'You are still on your own in {wgName}.',
		body: 'ManaWG only works with your flatmates: expenses and the cleaning plan need at least two. The button opens WhatsApp with a ready message and your invite link.',
		link: 'Prefer Signal or email? Send this link: {url}',
		button: 'Invite on WhatsApp',
		openFlat: 'Open your flat',
		footer: 'This is the second and last reminder about this flat.',
	},
	accountDeleted: {
		subject: 'Your account has been deleted',
		preheader: 'Your login has been removed.',
		title: 'Your account has been deleted.',
		removed:
			'Your login and your push and calendar subscriptions have been removed. Your name stays on earlier entries in your flat, so the amounts still add up for the others.',
		thanks: 'Thank you for the time together. You can create a new account at any time.',
		footer: 'This is the last email you will get from us.',
	},
	moveOut: {
		subject: 'Your move-out from {wgName}',
		preheaderOpen: 'Your open balances at move-out.',
		preheaderSettled: 'All settled.',
		title: 'You moved out of {wgName}.',
		intro:
			'Here is your final overview from {wgName}. Your entries stay in the flat so the amounts still add up for everyone else.',
		settled: 'You have no open balances. Everything is settled.',
		row: '{direction, select, owes {To {name}} other {From {name}}}',
		settleUp:
			'Settle up directly with your flatmates. An admin of the flat can reactivate your access if needed.',
		footer: 'This email comes only once, when you move out of a flat.',
	},
	statement: {
		subject: 'The {month} statement is ready',
		title: 'The {month} statement is ready.',
		preheader:
			'{people, plural, one {# person} other {# people}}, {expenses, plural, one {# expense} other {# expenses}}, {status, select, settled {all settled} owed {you are owed {amount}} multiple {open amounts in several currencies} other {you owe {amount}}}.',
		segmentSettled: 'All settled',
		segmentOwed: 'You are owed',
		segmentOwes: 'You owe',
		openAsOf: 'Open, as of {date}',
		total: 'Total',
		expenses: 'Expenses',
		share: 'Your share',
		transferFrom: 'from {name}',
		transferTo: 'to {name}',
		viewStatement: 'View statement',
		attached: 'The statement is attached as a PDF.',
		cadence: 'Once a month, on the 1st.',
	},
} satisfies Catalog<typeof de>;
