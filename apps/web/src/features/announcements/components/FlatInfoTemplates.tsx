import { useTranslations } from 'next-intl';
import { ThingTile } from '@/components/ui/thing';
import { FLAT_INFO } from '@/features/announcements/flat-info';

/** What everyone in the flat needs to know; a tap fills in the text and pins the post. */
export function FlatInfoTemplates({
	onPick,
	disabled,
}: {
	onPick: (text: string) => void;
	disabled: boolean;
}) {
	const t = useTranslations('pinboard.info');
	return (
		<fieldset disabled={disabled} className="-mx-5 min-w-0 shrink-0">
			<legend className="sr-only">{t('legend')}</legend>
			<div className="flex overflow-x-auto px-3 [scrollbar-width:none]">
				{FLAT_INFO.map(({ id, thing }) => (
					<button
						key={id}
						type="button"
						tabIndex={0}
						onClick={() => onPick(t(`${id}.text`))}
						className="flex w-18.5 shrink-0 flex-col items-center gap-1.5 rounded-xl px-0.5 py-1 text-center text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.94]"
					>
						<ThingTile thing={thing} size={48} />
						<span className="w-full hyphens-auto break-words">{t(`${id}.label`)}</span>
					</button>
				))}
			</div>
		</fieldset>
	);
}
