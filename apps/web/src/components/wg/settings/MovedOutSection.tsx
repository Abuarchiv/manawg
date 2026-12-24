'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/Toast';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { Group, Row, SETTINGS_TITLE_ID } from '@/components/wg/settings/rows';
import { type Member, useWg } from '@/components/wg/WgContextProvider';
import { isRateLimited } from '@/core/http/error-codes';
import { apiFetch } from '@/core/infra/api-client';
import { MAX_MEMBERS_PER_WG } from '@/shared/lib/limits';

/** Former flatmates; an admin can bring them back. Active ones are in the profile tab. */
export function MovedOutSection() {
	const t = useTranslations('settings.members');
	const common = useTranslations('common');
	const actions = useTranslations('settings.actions');
	const toast = useToast();
	const { wg, members, identity, isAdmin, refreshMembers } = useWg();
	const [reactivatingId, setReactivatingId] = useState<string | null>(null);
	const [toConfirm, setToConfirm] = useState<Member | null>(null);
	const movedOut = members.filter((member) => !member.active);

	async function reactivate(member: Member): Promise<void> {
		if (reactivatingId) return;
		setReactivatingId(member.id);
		const res = await apiFetch<{ member: { id: string; name: string; active: boolean } }>(
			`/api/wg/${encodeURIComponent(wg.shareCode)}/members/${member.id}`,
			{
				method: 'PATCH',
				memberId: identity.memberId,
				body: JSON.stringify({ active: true }),
			},
		);
		if (res.ok) {
			toast.success(t('reactivated', { name: member.name }));
			// The row goes away with its button; the keyboard stays on this page.
			document.getElementById(SETTINGS_TITLE_ID)?.focus({ preventScroll: true });
			void refreshMembers();
		} else {
			toast.error(
				isRateLimited(res.error, res.status)
					? common('errors.rateLimited')
					: res.error === 'member_limit_reached'
						? t('errors.limit', { max: String(MAX_MEMBERS_PER_WG) })
						: t('errors.reactivateFailed'),
			);
		}
		setReactivatingId(null);
	}

	if (movedOut.length === 0) return null;
	return (
		<Group title={t('movedOut')}>
			<ul>
				{movedOut.map((member) => (
					<li key={member.id}>
						<Row
							lead={<MemberAvatar name={member.name} size={48} className="grayscale" />}
							label={member.name}
							detail={member.hasAccount === false ? t('movedOutNoAccount') : t('movedOutKept')}
						>
							{isAdmin && (
								<Button
									type="button"
									variant="secondary"
									size="sm"
									className="ml-auto shrink-0"
									disabled={reactivatingId === member.id}
									aria-label={t('reactivateAria', { name: member.name })}
									onClick={() => {
										if (member.hasAccount === false) setToConfirm(member);
										else void reactivate(member);
									}}
								>
									{reactivatingId === member.id && <Spinner aria-hidden />}
									{t('reactivate')}
								</Button>
							)}
						</Row>
					</li>
				))}
			</ul>

			<AlertDialog
				open={toConfirm !== null}
				onOpenChange={(open) => {
					if (!open) setToConfirm(null);
				}}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<MemberAvatar name={toConfirm?.name ?? ''} size={56} className="mb-2" />
						<AlertDialogTitle>
							{t('reactivateDialog.title', { name: toConfirm?.name ?? '' })}
						</AlertDialogTitle>
						<AlertDialogDescription>
							{t('reactivateDialog.body', { name: toConfirm?.name ?? '' })}
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>{actions('cancel')}</AlertDialogCancel>
						<Button
							onClick={() => {
								setToConfirm(null);
								if (toConfirm) void reactivate(toConfirm);
							}}
						>
							{t('reactivateDialog.confirm')}
						</Button>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</Group>
	);
}
