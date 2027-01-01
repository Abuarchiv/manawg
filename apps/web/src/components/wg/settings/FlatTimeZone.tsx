'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { NativeSelectOption } from '@/components/ui/native-select';
import { useToast } from '@/components/ui/Toast';
import { DetailRow } from '@/components/wg/DetailRow';
import { SelectRow } from '@/components/wg/SelectRow';
import { subjectError } from '@/components/wg/settings/settings-errors';
import { useWg } from '@/components/wg/WgContextProvider';
import { apiFetch } from '@/core/infra/api-client';
import { deviceTimeZone } from '@/core/utils/device-time-zone';
import { storedTimeZone, timeZoneLabel } from '@/core/validators/time-zone';
import { useMessage } from '@/shared/i18n/message';

/** Whose clock decides what is due today; found out when the flat is created, the admin can change it. */
export function FlatTimeZone() {
	const t = useTranslations('settings.timeZone');
	const m = useMessage();
	const toast = useToast();
	const router = useRouter();
	const { wg, identity, isAdmin } = useWg();
	/** Shown until the refreshed page brings the saved value. */
	const [picked, setPicked] = useState<string | null>(null);
	// biome-ignore lint/correctness/useExhaustiveDependencies: a new value from the server wins
	useEffect(() => setPicked(null), [wg.timeZone]);
	// Server and browser know different lists, so this one's is added after hydration.
	const [zones, setZones] = useState<string[]>([]);
	useEffect(() => {
		const device = deviceTimeZone();
		const known = Intl.supportedValuesOf?.('timeZone') ?? [];
		const names = new Set((device ? [device, ...known] : known).map(storedTimeZone));
		setZones([...names].sort((a, b) => timeZoneLabel(a).localeCompare(timeZoneLabel(b), 'en')));
	}, []);

	async function save(timeZone: string): Promise<void> {
		setPicked(timeZone);
		const res = await apiFetch<unknown>(`/api/wg/${encodeURIComponent(wg.shareCode)}`, {
			method: 'PATCH',
			memberId: identity.memberId,
			body: JSON.stringify({ timeZone }),
		});
		if (res.ok) {
			toast.success(t('saved'));
			router.refresh();
			return;
		}
		setPicked(null);
		toast.error(
			res.status === 403
				? t('adminOnly')
				: m(
						subjectError(
							'settings.timeZone.errors.subject',
							res.status === 0 ? 'common.errors.network' : 'common.errors.retry',
						),
					),
		);
	}

	const value = picked ?? wg.timeZone;
	return (
		<div className="flex flex-col">
			{isAdmin ? (
				<SelectRow
					id="flat-time-zone"
					label={t('label')}
					display={timeZoneLabel(value)}
					value={value}
					onChange={(zone) => void save(zone)}
					disabled={false}
				>
					{(zones.includes(value) ? zones : [value, ...zones]).map((zone) => (
						<NativeSelectOption key={zone} value={zone}>
							{timeZoneLabel(zone)}
						</NativeSelectOption>
					))}
				</SelectRow>
			) : (
				<DetailRow label={t('label')}>{timeZoneLabel(value)}</DetailRow>
			)}
			<p className="text-meta text-muted-foreground">{t('note')}</p>
		</div>
	);
}
