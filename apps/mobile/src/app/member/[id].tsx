import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { isRateLimited, mutationError } from '@/core/http/error-codes';
import { formatMoney } from '@/core/utils/money';
import type { Message, MessageKey } from '@/shared/i18n/message';
import { MEMBER_NAME_MAX_LENGTH } from '@/shared/lib/limits';
import { ActionRow } from '~/components/action-row';
import { OpenWith } from '~/components/balance';
import { ExpenseSheet, SheetFallback, useCloseSheet } from '~/components/expense-sheet';
import { PersonPanel } from '~/components/lead';
import { useSnackbar } from '~/components/snackbar';
import { Button, ErrorText, Field, MemberAvatar, Typography } from '~/components/ui';
import { api, errorCode } from '~/lib/api';
import { writeError } from '~/lib/api-errors';
import { confirm } from '~/lib/confirm';
import { errorFeedback, successFeedback } from '~/lib/haptics';
import { useHiddenMembers } from '~/lib/hidden-members';
import { locale, type NativeKey, useT } from '~/lib/i18n';
import { sameBody } from '~/lib/idempotent';
import { openReport } from '~/lib/open-report';
import { flatKey, flatPath, type Member, useMembers } from '~/lib/queries';
import { useFlat, useSession } from '~/lib/session';
import { FACE } from '~/lib/theme';
import { useIdempotent } from '~/lib/use-idempotent';
import { useIsOpen } from '~/lib/use-is-open';

/** Someone in the flat: your own name and the way out, or what is open with a flatmate and what can be done about them. */
export default function MemberSheet() {
	const t = useT();
	const flat = useFlat();
	const { id } = useLocalSearchParams<{ id: string }>();
	const members = useMembers();
	const found = members.data?.members.find((member) => member.id === id && member.active);
	// Stays on the sheet while it slides away after the person has left the flat.
	const [shown, setShown] = useState(found);
	if (found && found !== shown) setShown(found);
	const member = found ?? shown;
	return (
		<ExpenseSheet title={t(id === flat.memberId ? 'native.you' : 'settings.people.member')}>
			{member ? (
				<>
					<Face member={member} />
					{member.id === flat.memberId ? (
						<Own member={member} />
					) : (
						<>
							<OpenWith memberId={member.id} />
							<Flatmate member={member} />
						</>
					)}
				</>
			) : (
				<SheetFallback
					queries={[members]}
					lead={{ key: 'shell.wgProvider.notLoaded' }}
					gone="chores.errors.memberNotInFlat"
				/>
			)}
		</ExpenseSheet>
	);
}

function Face({ member }: { member: Member }) {
	const t = useT();
	return (
		<PersonPanel name={member.name} figure>
			<View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
				<View style={{ flex: 1, minWidth: 0 }}>
					<Typography variant="title" accessibilityRole="header">
						{member.name}
					</Typography>
					<Typography variant="strong" style={{ marginTop: 4 }}>
						{t(member.isAdmin ? 'settings.people.admin' : 'settings.people.member')}
					</Typography>
				</View>
				<MemberAvatar name={member.name} size={FACE.portrait} />
			</View>
		</PersonPanel>
	);
}

/** Your own sheet: the name the others see, and moving out. */
function Own({ member }: { member: Member }) {
	const t = useT();
	const flat = useFlat();
	const client = useQueryClient();
	const { refresh } = useSession();
	const close = useCloseSheet('/account');
	const show = useSnackbar();
	const isOpen = useIsOpen();
	const moveOut = useMoveOut(member, 'leave');
	const alone = useMembers().data?.members.filter(({ active }) => active).length === 1;
	// The name the form was opened on. The server refuses when someone else renamed meanwhile.
	const [before, setBefore] = useState(member.name);
	const [name, setName] = useState(member.name);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<NativeKey | Message | null>(null);

	async function save() {
		const next = name.trim();
		if (!next) return setError('native.nameMissing');
		if (next === before) return close();
		setSaving(true);
		setError(null);
		try {
			await api(flatPath(flat, `members/${member.id}`), {
				method: 'PATCH',
				body: { name: next, expectedName: before },
				memberId: flat.memberId,
			});
		} catch (cause) {
			const code = errorCode(cause);
			const latest = code === 'name_changed' ? await readName() : undefined;
			// An earlier attempt without an answer has already saved this very name.
			if (latest !== next) {
				if (latest) setBefore(latest);
				errorFeedback();
				setSaving(false);
				const problem = latest
					? 'native.nameChanged'
					: writeError(
							code,
							mutationError(
								{ key: 'settings.memberName.errors.subject' },
								code,
								{ name_taken: { key: 'settings.memberName.errors.taken' } },
								{
									key: 'chores.errors.sentence',
									values: { subject: { key: 'settings.memberName.errors.subject' } },
								},
							),
						);
				return isOpen() ? setError(problem) : show({ text: t(problem) });
			}
		}
		// Every list names its people, so the whole flat is read again.
		void client.invalidateQueries({ queryKey: ['flat', flat.code] });
		successFeedback();
		close();
		show({ text: t('settings.memberName.saved') });
	}

	async function readName() {
		const key = flatKey(flat, 'members');
		await client.invalidateQueries({ queryKey: key });
		return client
			.getQueryData<{ members: Member[] }>(key)
			?.members.find((item) => item.id === member.id)?.name;
	}

	return (
		<>
			<View style={{ gap: 12 }}>
				<Field
					label={t('settings.memberName.label')}
					value={name}
					onChangeText={(text) => {
						setName(text);
						setError(null);
					}}
					maxLength={MEMBER_NAME_MAX_LENGTH}
					autoCapitalize="words"
					autoCorrect={false}
					returnKeyType="done"
					onSubmitEditing={() => void save()}
					error={error ? t(error) : null}
				/>
				<Button
					size="large"
					label={t('settings.actions.save')}
					busy={saving}
					disabled={moveOut.busy}
					onPress={() => void save()}
				/>
			</View>
			<View>
				<ErrorText>{moveOut.error}</ErrorText>
				<ActionRow
					title={t('settings.dangerZone.leaveTitle')}
					detail={t(
						alone
							? 'native.leaveAlone'
							: member.isAdmin
								? 'native.leaveAdmin'
								: 'settings.dangerZone.leaveHint',
					)}
					destructive
					busy={moveOut.busy}
					onPress={
						alone || member.isAdmin || saving
							? undefined
							: () =>
									void moveOut.ask(() => {
										close();
										void refresh();
									})
					}
				/>
			</View>
		</>
	);
}

/** Someone else's sheet: report or hide them, and as an admin hand over the role or move them out. */
function Flatmate({ member }: { member: Member }) {
	const t = useT();
	const flat = useFlat();
	const client = useQueryClient();
	const idempotent = useIdempotent();
	const close = useCloseSheet('/account');
	const show = useSnackbar();
	const isOpen = useIsOpen();
	const isAdmin = useMembers().data?.viewerIsAdmin === true;
	const moveOut = useMoveOut(member, 'moveOut');
	const hiddenMembers = useHiddenMembers();
	const isHidden = hiddenMembers.hidden.has(member.id);
	const [promoting, setPromoting] = useState(false);
	const [error, setError] = useState<Message | null>(null);
	const { name } = member;

	function finish(text: string) {
		close();
		show({ text });
	}

	async function promote() {
		setPromoting(true);
		setError(null);
		try {
			await idempotent('promote', sameBody({ id: member.id }), (idempotencyKey) =>
				api(flatPath(flat, `members/${member.id}/admin`), {
					method: 'POST',
					body: {},
					memberId: flat.memberId,
					idempotencyKey,
				}),
			);
			successFeedback();
			finish(t('settings.members.promoted', { name }));
		} catch (cause) {
			errorFeedback();
			const problem = promoteError(errorCode(cause));
			if (isOpen()) setError(problem);
			else show({ text: t(problem) });
			setPromoting(false);
		}
		void client.invalidateQueries({ queryKey: flatKey(flat, 'members') });
	}

	return (
		<View>
			<ErrorText>{error ? t(error) : moveOut.error}</ErrorText>
			<ActionRow title={t('native.report')} onPress={() => openReport('member', member.id)} />
			<ActionRow
				title={t(isHidden ? 'native.showTexts' : 'native.hideTexts')}
				detail={isHidden ? undefined : t('native.hideTextsHint')}
				onPress={() => (isHidden ? hiddenMembers.show : hiddenMembers.hide)(member.id)}
			/>
			{isAdmin ? (
				<>
					<ActionRow
						title={t('settings.members.transferAdmin')}
						detail={t('settings.members.transferAdminDetail')}
						busy={promoting}
						onPress={() => {
							if (moveOut.busy) return;
							confirm(t, {
								title: t('settings.members.promoteDialog.title'),
								body: t('settings.members.promoteDialog.body', { name }),
								action: t('settings.members.promoteDialog.confirm'),
								onConfirm: () => void promote(),
							});
						}}
					/>
					<ActionRow
						title={t('settings.members.moveOut')}
						destructive
						busy={moveOut.busy}
						onPress={() => {
							if (promoting) return;
							setError(null);
							void moveOut.ask(() => finish(t('settings.members.movedOutDone', { name })));
						}}
					/>
				</>
			) : null}
		</View>
	);
}

const PROMOTE_ERRORS: Record<string, MessageKey> = {
	member_inactive: 'settings.members.errors.inactive',
	member_not_linked: 'settings.members.errors.notLinked',
	member_not_found: 'chores.errors.memberNotInFlat',
};

function promoteError(code: string): Message {
	if (isRateLimited(code)) return { key: 'common.errors.rateLimited' };
	return { key: PROMOTE_ERRORS[code] ?? 'settings.members.errors.promoteFailed' };
}

/** What the server knows about a member that matters before they go. */
type Farewell = {
	openBalances: {
		name: string | null;
		amount_cents: number;
		currency: string;
		direction: 'owes' | 'owed';
		member_id: string;
	}[];
	finalMail: boolean;
};

/** Says what stays open, asks, and then takes a member out of the flat; `leave` is about yourself. */
function useMoveOut(member: Member, mode: 'leave' | 'moveOut') {
	const t = useT();
	const flat = useFlat();
	const client = useQueryClient();
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const { name } = member;
	const path = flatPath(flat, `members/${member.id}`);
	const show = useSnackbar();
	const isOpen = useIsOpen();
	const text = (part: 'title' | 'description' | 'finalMail' | 'loadFailed' | 'confirm') =>
		t({ key: `settings.deactivate.${part}`, values: { mode, name } });

	function debtLine(balance: Farewell['openBalances'][number]) {
		const other = balance.name ?? t('common.unknownPerson');
		const owes = balance.direction === 'owes';
		const [from, to] = owes ? [name, other] : [other, name];
		const [fromId, toId] = owes ? [member.id, balance.member_id] : [balance.member_id, member.id];
		const side =
			fromId === flat.memberId ? 'youOwe' : toId === flat.memberId ? 'owesYou' : 'others';
		const amount = formatMoney(balance.amount_cents, balance.currency, { locale });
		return `${t('settings.debt', { side, from, to })}: ${amount}`;
	}

	/** What stays open; a list that cannot be read does not hold anybody back. */
	async function openPoints(): Promise<string> {
		try {
			const { openBalances, finalMail } = await api<Farewell>(path, { memberId: flat.memberId });
			const open =
				openBalances.length === 0
					? t('settings.deactivate.none')
					: [`${t('settings.deactivate.remain')}:`, ...openBalances.map(debtLine)].join('\n');
			return finalMail ? `${open}\n\n${text('finalMail')}` : open;
		} catch {
			return text('loadFailed');
		}
	}

	async function ask(onDone: () => void) {
		setBusy(true);
		setError(null);
		const open = await openPoints();
		setBusy(false);
		confirm(t, {
			title: text('title'),
			body: `${text('description')}\n\n${open}`,
			action: text('confirm'),
			onConfirm: () => void send(onDone),
		});
	}

	async function send(onDone: () => void) {
		setBusy(true);
		try {
			await api(path, { method: 'PATCH', body: { active: false }, memberId: flat.memberId });
			successFeedback();
			onDone();
			// After leaving, this flat no longer answers; the caller then reads the account's flats.
			if (mode === 'moveOut') void client.invalidateQueries({ queryKey: ['flat', flat.code] });
		} catch (cause) {
			errorFeedback();
			setBusy(false);
			const code = errorCode(cause);
			const refuse = (text: string) => (isOpen() ? setError(text) : show({ text }));
			if (code === 'admin_required' && mode === 'leave') refuse(t('native.leaveAdmin'));
			else if (isRateLimited(code)) refuse(t('common.errors.rateLimited'));
			else {
				const key =
					code === 'admin_required'
						? 'settings.deactivate.adminRequired'
						: 'settings.deactivate.saveFailed';
				refuse(t({ key, values: { mode } }));
			}
		}
	}

	return { ask, busy, error };
}
