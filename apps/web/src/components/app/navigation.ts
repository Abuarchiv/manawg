import {
	CalendarDays,
	ListChecks,
	Megaphone,
	MessageCircle,
	Package,
	Receipt,
	Repeat2,
	Sparkles,
} from 'lucide-react';

/** Labels are `shell.nav.*` catalog keys; `NavItem` and `SubNav` render them. */
export const HOME_NAV_LABEL = 'shell.nav.home';

export const WG_SECTIONS = [
	{
		label: 'shell.nav.cleaning',
		iconKey: 'chores',
		pages: [{ slug: 'chores', label: 'shell.nav.cleaning', icon: Sparkles }],
		related: [],
	},
	{
		label: 'shell.nav.shopping',
		iconKey: 'shopping',
		pages: [
			{ slug: 'shopping', label: 'shell.nav.shoppingList', icon: ListChecks },
			{ slug: 'supplies', label: 'shell.nav.supplies', icon: Package },
		],
		related: [],
	},
	{
		label: 'shell.nav.finance',
		iconKey: 'finances',
		pages: [
			{ slug: 'expenses', label: 'shell.nav.expenses', icon: Receipt },
			{ slug: 'recurring', label: 'shell.nav.fixedCosts', icon: Repeat2 },
		],
		// Finance actions with their own page: no segment, but the tab stays active.
		related: ['reminders', 'import', 'statement'],
	},
	{
		label: 'shell.nav.community',
		iconKey: 'community',
		pages: [
			{ slug: 'pinboard', label: 'shell.nav.noticeboard', icon: Megaphone },
			{ slug: 'chat', label: 'shell.nav.chat', icon: MessageCircle },
			{ slug: 'calendar', label: 'shell.nav.calendar', icon: CalendarDays },
		],
		related: [],
	},
] as const;

/** Pages outside the tab bar: the header shows their title and the way back. */
export const DETAIL_PAGES: Record<string, { title: string; back: string; backLabel: string }> = {
	settings: { title: 'shell.nav.settings', back: '', backLabel: 'shell.nav.home' },
	activity: { title: 'shell.nav.activity', back: '', backLabel: 'shell.nav.home' },
	reminders: { title: 'shell.nav.reminders', back: '/expenses', backLabel: 'shell.nav.expenses' },
	statement: { title: 'shell.nav.statement', back: '/expenses', backLabel: 'shell.nav.expenses' },
};

export function getWgSection(pathname: string) {
	const match = pathname.match(/^(\/wg\/[^/]+)\/([^/]+)/);
	if (!match) return null;
	const section = WG_SECTIONS.find((item) => item.pages.some((page) => page.slug === match[2]));
	return section ? { ...section, baseHref: match[1] } : null;
}
