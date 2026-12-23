'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button, buttonVariants } from '@/components/ui/button';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { ClockIcon, CrownIcon, LeaveIcon } from '@/components/ui/icons';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/Toast';
import { ThingTile } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import {
	debtSide,
	MemberDeactivateDialog,
	type OpenDebt,
} from '@/components/wg/MemberDeactivateDialog';
import { SheetBar } from '@/components/wg/SheetBar';
import {
	type PendingAdminTransfer,
	postAdminTransfer,
} from '@/components/wg/settings/admin-transfer';
import { RemoveMenu, RowButton, RowIcon, RowLink } from '@/components/wg/settings/rows';
import { type Member, useWg } from '@/components/wg/WgContextProvider';
import { isRateLimited } from '@/core/http/error-codes';
import { formatEuroCents } from '@/core/utils/money';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';

/** The faces in the profile tab. */
export const FLATMATES_ID = 'flatmates';

const MAX_LATEST = 3;
/** On a narrow sheet the pictures need a line of their own and stand below the words. */
const LATEST_PLACE = 'ml-auto shrink-0 @max-[17rem]:ml-[62px]';

/** The last things someone did. */
function Latest({ things }: { things: readonly Thing[] }) {
	return (
		<span aria-hidden className={cn(LATEST_PLACE, 'flex gap-1')}>
			{things.slice(0, MAX_LATEST).map((thing) => (
				<ThingTile key={thing} thing={thing} size={36} />
			))}
		</span>
	);
}

/** What is open between you and this person, with the way to the money page. */
function Between({
	debts,
	personId,
	viewerId,
	moneyHref,
}: {
	debts: readonly OpenDebt[];
	personId: string;
	viewerId: string;
	moneyHref: string;
}) {
	const t = useTranslations('settings');
	const locale = useLocale() as Locale;
	const open = debts.filter(
		({ fromId, toId }) =>
			(fromId === viewerId && toId === personId) || (fromId === personId && toId === viewerId),
	);
	if (open.length === 0)
		return (
			<p className="flex min-h-18.25 items-center text-lg font-semibold">{t('members.even')}</p>
		);
	return open.map(({ fromId, fromName, toId, toName, cents, currency }) => {
		const youOwe = fromId === viewerId;
		return (
			<div key={`${currency}-${fromId}`} className="py-1">
				<p className="text-body font-semibold [overflow-wrap:anywhere]">
					{t('debt', { side: debtSide({ fromId, toId }, viewerId), from: fromName, to: toName })}
				</p>
				<div className="flex flex-wrap items-center justify-between gap-2">
					<p className="text-[clamp(1.125rem,10cqw,2rem)] leading-none font-cut">
						{formatEuroCents(cents, currency, { locale })}
					</p>
					<Link
						href={moneyHref}
						className={cn(
							buttonVariants({ variant: youOwe ? 'default' : 'secondary' }),
							'min-h-11 px-5',
						)}
					>
						{t(youOwe ? 'members.settle' : 'members.toMoney')}
					</Link>
				</div>
			</div>
		);
	});
}

/** A flatmate as a sheet: what is open between you, what they did, and for admins handover and move-out. */
export function MemberSheet({
	member,
	debts,
	latest,
	onClose,
}: {
	member: Member | null;
	/** `undefined` while they load, `null` when there was no answer. */
	debts: readonly OpenDebt[] | null | undefined;
	/** Pictures of what the person did last, newest first. */
	latest: readonly Thing[];
	onClose: () => void;
}) {
	const t = useTranslations('settings.members');
	const common = useTranslations('common');
	const actions = useTranslations('settings.actions');
	const toast = useToast();
	const { wg, identity, isAdmin, refreshMembers } = useWg();
	const encodedShareCode = encodeURIComponent(wg.shareCode);
	const [dialog, setDialog] = useState<'promote' | 'moveOut' | null>(null);
	const [promoting, setPromoting] = useState(false);
	const [promoteError, setPromoteError] = useState<string | null>(null);
	/** The face that opened the sheet leaves the page: the focus goes to the others instead. */
	const goneRef = useRef(false);
	const pendingTransferRef = useRef<PendingAdminTransfer['current']>(null);
	// The sheet keeps its person while it slides out.
	const [person, setPerson] = useState(member);
	if (member && member !== person) setPerson(member);
	const _longestWord = Math.max(...(person?.name ?? '').split(/[\s-]+/).map((word) => word.length));

	async function transferAdmin(person: Member): Promise<void> {
		if (promoting) return;
		setPromoting(true);
		setPromoteError(null);
		const res = await postAdminTransfer({
			adminsUrl: `/api/wg/${encodedShareCode}/members/${person.id}/admin`,
			actorMemberId: identity.memberId,
			targetMemberId: person.id,
			pending: pendingTransferRef,
		});
		setPromoting(false);
		if (!res.ok) {
			setPromoteError(
				isRateLimited(res.error, res.status)
					? common('errors.rateLimited')
					: res.error === 'member_inactive'
						? t('errors.inactive')
						: res.error === 'member_not_linked'
							? t('errors.notLinked')
							: t('errors.promoteFailed'),
			);
			return;
		}
		finish(t('promoted', { name: person.name }));
	}

	function finish(message: string, { gone = false } = {}): void {
		goneRef.current = gone;
		setDialog(null);
		onClose();
		toast.success(message);
		void refreshMembers();
	}

	return (
		<>
			<Drawer
				open={member !== null}
				onOpenChange={(open) => {
					if (!open) onClose();
				}}
			>
				{person && (
					<DrawerContent
						finalFocus={() => (goneRef.current && document.getElementById(FLATMATES_ID)) || true}
					>
						<SheetBar
							title={<span className="sr-only">{person.name}</span>}
							action={
								isAdmin && (
									<RemoveMenu
										label={t('actionsAria', { name: person.name })}
										action={t('moveOut')}
										icon={LeaveIcon}
										onSelect={() => setDialog('moveOut')}
									/>
								)
							}
						/>
						<div className="flex shrink-0 flex-col items-center gap-2 px-5 pb-2 text-center">
							<MemberAvatar name={person.name} size={72} />
							<div>
								<p
									aria-hidden
									className="text-2xl leading-tight font-cut text-balance hyphens-auto [overflow-wrap:anywhere]"
								>
									{person.name}
								</p>
								{person.isAdmin && <p className="text-meta text-muted-foreground">{t('admin')}</p>}
							</div>
						</div>
						<div className="@container min-h-0 overflow-y-auto px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
							<div className="mb-3 empty:hidden">
								{debts === undefined && <Skeleton className="h-18.25 rounded-3xl" />}
								{debts && (
									<Between
										debts={debts}
										personId={person.id}
										viewerId={identity.memberId}
										moneyHref={`/wg/${encodedShareCode}/expenses`}
									/>
								)}
							</div>
							<RowLink
								href={`/wg/${encodedShareCode}/activity?who=${encodeURIComponent(person.id)}`}
								lead={
									<RowIcon>
										<ClockIcon />
									</RowIcon>
								}
								label={t('history')}
								detail={t('historyDetail', { name: person.name })}
							>
								{debts === undefined ? (
									<Skeleton className={cn(LATEST_PLACE, 'h-[48px] w-[124px]')} />
								) : (
									latest.length > 0 && <Latest things={latest} />
								)}
							</RowLink>
							{isAdmin && (
								<RowButton
									aria-label={t('transferAdminAria', { name: person.name })}
									onClick={() => {
										setPromoteError(null);
										setDialog('promote');
									}}
									lead={
										<RowIcon>
											<CrownIcon />
										</RowIcon>
									}
									label={t('transferAdmin')}
									detail={t('transferAdminDetail')}
								/>
							)}
						</div>
					</DrawerContent>
				)}
			</Drawer>

			{person && (
				<AlertDialog
					open={dialog === 'promote'}
					onOpenChange={(open) => {
						if (!open && !promoting) setDialog(null);
					}}
				>
					<AlertDialogContent>
						<AlertDialogHeader>
							<MemberAvatar name={person.name} size={64} className="mb-2" />
							<AlertDialogTitle>{t('promoteDialog.title')}</AlertDialogTitle>
							<AlertDialogDescription>
								{t('promoteDialog.body', { name: person.name })}
							</AlertDialogDescription>
						</AlertDialogHeader>
						{promoteError && (
							<Alert variant="destructive">
								<AlertDescription>{promoteError}</AlertDescription>
							</Alert>
						)}
						<AlertDialogFooter>
							<AlertDialogCancel disabled={promoting}>{actions('cancel')}</AlertDialogCancel>
							<Button onClick={() => void transferAdmin(person)} disabled={promoting}>
								{promoting && <Spinner aria-hidden />}
								{t('promoteDialog.confirm')}
							</Button>
						</AlertDialogFooter>
					</AlertDialogContent>
				</AlertDialog>
			)}

			{person && dialog === 'moveOut' && (
				<MemberDeactivateDialog
					encodedShareCode={encodedShareCode}
					member={person}
					viewerMemberId={identity.memberId}
					debts={debts}
					onClose={() => setDialog(null)}
					onDeactivated={(name) => finish(t('movedOutDone', { name }), { gone: true })}
				/>
			)}
		</>
	);
}
