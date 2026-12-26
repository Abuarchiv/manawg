import { useTranslations } from 'next-intl';
import { actionLabelSubject } from '@/features/announcements/components/action-label-subject';
import { PostReuseSheet } from '@/features/announcements/components/PostReuseSheet';
import type { ReuseSheetProps } from '@/features/chat/components/reuse-sheet-slot';

export function ChatReuseSheet(props: ReuseSheetProps) {
	const t = useTranslations('pinboard.subject');
	return (
		<PostReuseSheet
			{...props}
			hasAppointment={false}
			actionSubject={actionLabelSubject(props.text, t('emptyPost'))}
		/>
	);
}
