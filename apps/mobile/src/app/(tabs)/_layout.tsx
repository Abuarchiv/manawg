import { NativeTabs } from 'expo-router/native-tabs';
import { countOwnDueChores } from '@/components/wg/own-due-chores';
import { useT } from '~/lib/i18n';
import { useChatUnread, useChores } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { FONT, useColors } from '~/lib/theme';

/**
 * Icons of `NavItem` in the web app (`scripts/generate-tab-icons.mjs`): outlined at rest, filled
 * when active, tinted by the bar, with the name below as on the web.
 */
const ICONS = {
	home: {
		default: require('../../../assets/tabs/home.png'),
		selected: require('../../../assets/tabs/home-filled.png'),
	},
	plan: {
		default: require('../../../assets/tabs/plan.png'),
		selected: require('../../../assets/tabs/plan-filled.png'),
	},
	shopping: {
		default: require('../../../assets/tabs/shopping.png'),
		selected: require('../../../assets/tabs/shopping-filled.png'),
	},
	finances: {
		default: require('../../../assets/tabs/finances.png'),
		selected: require('../../../assets/tabs/finances-filled.png'),
	},
	chat: {
		default: require('../../../assets/tabs/chat.png'),
		selected: require('../../../assets/tabs/chat-filled.png'),
	},
};

/** Called, not rendered as a component: `NativeTabs` only finds its triggers among its own children. */
function tab(
	name: string,
	label: string,
	icon: (typeof ICONS)[keyof typeof ICONS],
	badge?: string | null,
) {
	return (
		<NativeTabs.Trigger name={name} labelVisibilityMode="labeled">
			<NativeTabs.Trigger.Label>{label}</NativeTabs.Trigger.Label>
			<NativeTabs.Trigger.Icon src={icon} renderingMode="template" />
			{badge ? <NativeTabs.Trigger.Badge>{badge}</NativeTabs.Trigger.Badge> : null}
		</NativeTabs.Trigger>
	);
}

export default function TabsLayout() {
	const t = useT();
	const colors = useColors();
	const flat = useFlat();
	const chores = useChores();
	const due = countOwnDueChores(chores.data?.chores ?? [], flat.memberId);
	const unread = useChatUnread().data;
	return (
		<NativeTabs
			tintColor={colors.foreground}
			backgroundColor={colors.background}
			indicatorColor={colors.accent}
			rippleColor={`${colors.foreground}1a`}
			iconColor={{ default: `${colors.foreground}b3`, selected: colors.foreground }}
			labelStyle={{
				default: { fontFamily: FONT.regular },
				selected: { fontFamily: FONT.semibold },
			}}
			badgeBackgroundColor={colors.brand}
			badgeTextColor={colors.onBrand}
		>
			{tab('index', t('shell.nav.home'), ICONS.home)}
			{tab('chores', t('shell.nav.plan'), ICONS.plan, due > 0 ? String(due) : null)}
			{tab('shopping', t('shell.nav.shoppingTab'), ICONS.shopping)}
			{tab('expenses', t('shell.nav.finance'), ICONS.finances)}
			{tab(
				'chat',
				t('shell.nav.chat'),
				ICONS.chat,
				unread?.count ? `${unread.count}${unread.overflow ? '+' : ''}` : null,
			)}
		</NativeTabs>
	);
}
