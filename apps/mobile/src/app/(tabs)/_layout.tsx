import { NativeTabs } from 'expo-router/native-tabs';
import { Platform, useWindowDimensions } from 'react-native';
import { countOwnDueChores } from '@/components/wg/own-due-chores';
import { useT } from '~/lib/i18n';
import { useChatUnread, useChores } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { FONT, useColors } from '~/lib/theme';
import { useSendShopping } from '~/lib/use-send-shopping';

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

/** Android scales the labels with the text; from here on five of them no longer fit side by side. */
const LABEL_SCALE_MAX = 1.3;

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
	useSendShopping();
	const t = useT();
	const colors = useColors();
	const flat = useFlat();
	const chores = useChores();
	const due = countOwnDueChores(chores.data?.chores ?? [], flat.memberId, flat.timeZone);
	const unread = useChatUnread().data;
	const { fontScale } = useWindowDimensions();
	const labelSize =
		Platform.OS === 'android' ? { fontSize: 12 * Math.min(1, LABEL_SCALE_MAX / fontScale) } : {};
	return (
		<NativeTabs
			tintColor={colors.foreground}
			backgroundColor={colors.background}
			indicatorColor={colors.accent}
			rippleColor={`${colors.foreground}1a`}
			iconColor={{ default: `${colors.foreground}b3`, selected: colors.foreground }}
			labelStyle={{
				default: { fontFamily: FONT.regular, ...labelSize },
				selected: { fontFamily: FONT.semibold, ...labelSize },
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
