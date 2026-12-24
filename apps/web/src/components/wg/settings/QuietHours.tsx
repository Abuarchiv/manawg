import { useTranslations } from 'next-intl';
import { Switch } from '@/components/animate-ui/components/base/switch';
import { SelectRow } from '@/components/wg/SelectRow';
import { Group } from '@/components/wg/settings/rows';

const DEFAULT_START = 22;
const DEFAULT_END = 7;
const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const HINT_ID = 'notification-quiet-hint';

const label = (hour: number) => `${String(hour).padStart(2, '0')}:00`;

/** Hours without push: a switch, and from when to when while it is on. */
export function QuietHours({
	start,
	end,
	onSave,
}: {
	start: number | null;
	end: number | null;
	onSave: (start: number | null, end: number | null) => void;
}) {
	const t = useTranslations('settings.notifications.quiet');
	const on = start !== null && end !== null;
	const row = (edge: 'from' | 'to', value: number, onChange: (hour: number) => void) => (
		<SelectRow
			id={`quiet-${edge}`}
			label={t(edge)}
			name={t(`${edge}Aria`)}
			display={label(value)}
			value={value}
			onChange={(hour) => onChange(Number(hour))}
			disabled={false}
		>
			{HOURS.map((hour) => (
				<option key={hour} value={hour}>
					{label(hour)}
				</option>
			))}
		</SelectRow>
	);
	return (
		<Group
			title={t('title')}
			hint={<span id={HINT_ID}>{t('hint')}</span>}
			action={
				<Switch
					checked={on}
					aria-label={t('title')}
					aria-describedby={HINT_ID}
					onCheckedChange={(next) =>
						next ? onSave(DEFAULT_START, DEFAULT_END) : onSave(null, null)
					}
				/>
			}
		>
			{on && (
				<div>
					{row('from', start, (hour) => onSave(hour, end))}
					{row('to', end, (hour) => onSave(start, hour))}
				</div>
			)}
		</Group>
	);
}
