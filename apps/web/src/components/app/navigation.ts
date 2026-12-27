/** Labels are `shell.nav.*` catalog keys; `NavItem` renders them. */
export const HOME_NAV_LABEL = 'shell.nav.home';

/** The tabs next to the start page. `related` pages belong to a tab without having one. */
export const WG_SECTIONS = [
	{ label: 'shell.nav.plan', iconKey: 'plan', slug: 'chores', related: ['calendar'] },
	{
		label: 'shell.nav.shopping',
		/** Short enough for its fifth of the bar in every language. */
		tab: 'shell.nav.shoppingTab',
		iconKey: 'shopping',
		slug: 'shopping',
		related: ['supplies'],
	},
	{
		label: 'shell.nav.finance',
		iconKey: 'finances',
		slug: 'expenses',
		related: ['recurring', 'reminders', 'import', 'statement'],
	},
	{ label: 'shell.nav.chat', iconKey: 'chat', slug: 'chat', related: [] },
] as const;

/** Pages that belong to the start page and keep its tab active. */
export const HOME_RELATED = ['activity', 'pinboard'] as const;

const toExpenses = { back: '/expenses', backLabel: 'shell.nav.finance' };
const toStart = { back: '', backLabel: 'shell.nav.home' };

/** Pages outside the tab bar: the header shows their title and the way back. */
export const DETAIL_PAGES: Record<string, { title: string; back: string; backLabel: string }> = {
	settings: { title: 'shell.nav.settings', ...toStart },
	activity: { title: 'shell.nav.activity', ...toStart },
	pinboard: { title: 'shell.nav.noticeboard', ...toStart },
	calendar: { title: 'shell.nav.calendar', back: '/chores', backLabel: 'shell.nav.plan' },
	supplies: { title: 'shell.nav.supplies', back: '/shopping', backLabel: 'shell.nav.shopping' },
	recurring: { title: 'shell.nav.fixedCosts', ...toExpenses },
	reminders: { title: 'shell.nav.reminders', ...toExpenses },
	statement: { title: 'shell.nav.statement', ...toExpenses },
};
