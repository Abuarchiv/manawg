'use client';

import { useTranslations } from 'next-intl';
import { LogoutNotice } from '@/components/entry/LogoutNotice';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const NOTICES = [
	{ param: 'accountDeletion', value: 'done', key: 'accountDeleted' },
	{ param: 'accountDeletion', value: 'pending', key: 'accountDeletion' },
	{ param: 'deleted', value: '1', key: 'flatDeleted' },
	{ param: 'left', value: '1', key: 'leftFlat' },
] as const;

/** What just ended (account, flat, membership), told on the page the visitor lands on. */
export function EntryNotices({ search }: { search: URLSearchParams }) {
	const t = useTranslations('entry.public');
	return (
		<>
			<LogoutNotice />
			{NOTICES.filter(({ param, value }) => search.get(param) === value).map(({ key }) => (
				<Alert key={key} className="mb-3 bg-background/85">
					<AlertTitle>{t(`${key}.title`)}</AlertTitle>
					<AlertDescription className="text-foreground">{t(`${key}.body`)}</AlertDescription>
				</Alert>
			))}
		</>
	);
}
