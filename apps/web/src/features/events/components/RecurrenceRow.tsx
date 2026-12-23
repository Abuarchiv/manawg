import { ChevronDown, Repeat } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { DetailRow } from '@/components/wg/DetailRow';
import { PICKER_OVERLAY, PickerText } from '@/features/events/components/PickerText';
import { RECURRENCE_OPTIONS } from '@/features/events/events';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';

/** Select value for a rule the form cannot express; it stays as it is until another is chosen. */
export const KEEP_EXISTING_RECURRENCE = '__keep__';

export function RecurrenceRow({
	id,
	value,
	onChange,
	disabled,
}: {
	id: string;
	value: string;
	onChange: (value: string) => void;
	disabled: boolean;
}) {
	const t = useTranslations('events.recurrence');
	const render = useMessage();
	const option = RECURRENCE_OPTIONS.find((candidate) => candidate.value === value);
	return (
		<DetailRow icon={Repeat} label={<label htmlFor={id}>{t('label')}</label>}>
			<PickerText
				text={
					<>
						{option ? render(option.label) : t('existing')}
						<ChevronDown className="size-4 text-muted-foreground" />
					</>
				}
			>
				<NativeSelect
					id={id}
					value={value}
					onChange={(event) => onChange(event.target.value)}
					disabled={disabled}
					className={cn(PICKER_OVERLAY, '[&_select]:h-full [&_select]:min-h-0')}
				>
					{!option && (
						<NativeSelectOption value={KEEP_EXISTING_RECURRENCE}>
							{t('existing')}
						</NativeSelectOption>
					)}
					{RECURRENCE_OPTIONS.map((choice) => (
						<NativeSelectOption key={choice.value} value={choice.value}>
							{render(choice.label)}
						</NativeSelectOption>
					))}
				</NativeSelect>
			</PickerText>
		</DetailRow>
	);
}
