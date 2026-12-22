import { NativeTabs } from 'expo-router/native-tabs';
import { countOwnDueChores } from '@/components/wg/own-due-chores';
import { useT } from '~/lib/i18n';
import { useChores } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useColors } from '~/lib/theme';

export default function TabsLayout() {
	const t = useT();
	const colors = useColors();
	const flat = useFlat();
	const chores = useChores();
	const due = countOwnDueChores(chores.data?.chores ?? [], flat.memberId);
	return (
		<NativeTabs
			tintColor={colors.foreground}
			backgroundColor={colors.background}
			indicatorColor={colors.muted}
			labelStyle={{ selected: { color: colors.foreground } }}
		>
			<NativeTabs.Trigger name="index">
				<NativeTabs.Trigger.Label>{t('shell.nav.home')}</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon sf="house" md="home" />
			</NativeTabs.Trigger>
			<NativeTabs.Trigger name="shopping">
				<NativeTabs.Trigger.Label>{t('shell.nav.shopping')}</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon sf="cart" md="shopping_cart" />
			</NativeTabs.Trigger>
			<NativeTabs.Trigger name="chores">
				<NativeTabs.Trigger.Label>{t('shell.nav.cleaning')}</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon sf="checklist" md="checklist" />
				{due > 0 ? <NativeTabs.Trigger.Badge>{String(due)}</NativeTabs.Trigger.Badge> : null}
			</NativeTabs.Trigger>
			<NativeTabs.Trigger name="expenses">
				<NativeTabs.Trigger.Label>{t('shell.nav.expenses')}</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon sf="eurosign.circle" md="euro" />
			</NativeTabs.Trigger>
		</NativeTabs>
	);
}
