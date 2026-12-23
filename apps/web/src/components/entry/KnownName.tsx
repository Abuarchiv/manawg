import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { MemberAvatar } from '@/components/wg/MemberAvatar';

/** The account's name as flatmates will see it; it only becomes a field on request. */
export function KnownName({
	name,
	onEdit,
	disabled = false,
}: {
	name: string;
	onEdit: () => void;
	disabled?: boolean;
}) {
	const t = useTranslations('entry.name');
	return (
		<div className="flex min-w-0 flex-wrap items-center gap-3">
			<MemberAvatar name={name} size={48} />
			<span className="min-w-24 flex-1 text-lg font-bold [overflow-wrap:anywhere]">{name}</span>
			<Button
				type="button"
				variant="secondary"
				aria-label={t('changeLabel')}
				disabled={disabled}
				onClick={onEdit}
			>
				{t('change')}
			</Button>
		</div>
	);
}
