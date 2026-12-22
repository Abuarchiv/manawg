import { NativeTabs } from 'expo-router/native-tabs';
import { Platform } from 'react-native';
import { countOwnDueChores } from '@/components/wg/own-due-chores';
import { useT } from '~/lib/i18n';
import { useChores } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { FONT, useColors } from '~/lib/theme';

export default function TabsLayout() {
	const t = useT();
	const colors = useColors();
	const flat = useFlat();
	const chores = useChores();
	const due = countOwnDueChores(chores.data?.chores ?? [], flat.memberId);
	return (
		<NativeTabs
			tintColor={colors.foreground}
			backgroundColor={colors.card}
			indicatorColor={colors.accent}
			labelStyle={{
				default: { fontFamily: FONT.semibold, color: colors.mutedForeground },
				selected: { fontFamily: FONT.semibold, color: colors.foreground },
			}}
			// Only Android draws the indicator, in yellow, so its selected icon stays dark in dark mode.
			{...(Platform.OS === 'android'
				? { iconColor: { default: colors.mutedForeground, selected: colors.accentForeground } }
				: {})}
		>
			<NativeTabs.Trigger name="index">
				<NativeTabs.Trigger.Label>{t('shell.nav.home')}</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md="home" />
			</NativeTabs.Trigger>
			<NativeTabs.Trigger name="shopping">
				<NativeTabs.Trigger.Label>{t('shell.nav.shopping')}</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon
					sf={{ default: 'basket', selected: 'basket.fill' }}
					md="shopping_basket"
				/>
			</NativeTabs.Trigger>
			<NativeTabs.Trigger name="chores">
				<NativeTabs.Trigger.Label>{t('shell.nav.cleaning')}</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon sf="checklist" md="checklist" />
				{due > 0 ? <NativeTabs.Trigger.Badge>{String(due)}</NativeTabs.Trigger.Badge> : null}
			</NativeTabs.Trigger>
			<NativeTabs.Trigger name="expenses">
				<NativeTabs.Trigger.Label>{t('shell.nav.expenses')}</NativeTabs.Trigger.Label>
				<NativeTabs.Trigger.Icon
					sf={{ default: 'eurosign.circle', selected: 'eurosign.circle.fill' }}
					md="euro"
				/>
			</NativeTabs.Trigger>
		</NativeTabs>
	);
}
