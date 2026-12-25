import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { AccountDeleteSection } from '@/components/wg/settings/AccountDeleteSection';

/**
 * Quiet end of a page for accounts that have no WG settings yet: use another account, or delete
 * this one. Nothing here is loud; the dialog behind it warns.
 */
export function AccountEnd({
	switching,
	disabled,
	onSwitch,
	deletable,
}: {
	switching: boolean;
	disabled: boolean;
	onSwitch: () => void;
	deletable: boolean;
}) {
	const t = useTranslations('entry.signOut');
	return (
		<div className="mt-auto flex flex-col gap-1 pt-6 [&>button]:text-muted-foreground!">
			<Button type="button" variant="ghost" onClick={onSwitch} disabled={disabled}>
				{switching ? t('signingOut') : t('switch')}
			</Button>
			{deletable && <AccountDeleteSection />}
		</div>
	);
}
