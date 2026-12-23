import { Repeat } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { NativeSelectOption } from '@/components/ui/native-select';
import { SelectRow } from '@/components/wg/SelectRow';
import { RECURRENCE_OPTIONS } from '@/features/events/events';
import { useMessage } from '@/shared/i18n/message';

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
		<SelectRow
			id={id}
			icon={Repeat}
			label={t('label')}
			display={option ? render(option.label) : t('existing')}
			value={value}
			onChange={onChange}
			disabled={disabled}
		>
			{!option && (
				<NativeSelectOption value={KEEP_EXISTING_RECURRENCE}>{t('existing')}</NativeSelectOption>
			)}
			{RECURRENCE_OPTIONS.map((choice) => (
				<NativeSelectOption key={choice.value} value={choice.value}>
					{render(choice.label)}
				</NativeSelectOption>
			))}
		</SelectRow>
	);
}
