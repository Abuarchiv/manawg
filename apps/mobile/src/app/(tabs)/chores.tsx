import { useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { mutationError } from '@/core/http/error-codes';
import { formatShortDate } from '@/core/utils/time';
import { getChoreStatus, groupChoresForPlan } from '@/features/chores/chore-status';
import { formatChoreCadence } from '@/features/chores/components/chore-cadence';
import type { Chore, ChoreListResponse } from '@/features/chores/components/chore-types';
import type { Message } from '@/shared/i18n/message';
import { EmptyState, Screen, Section } from '~/components/screen';
import { useSnackbar } from '~/components/snackbar';
import { Avatar, Card, Icon, Row, Typography } from '~/components/ui';
import { api, errorCode } from '~/lib/api';
import { locale, useT } from '~/lib/i18n';
import { flatKey, flatPath, type Member, useChores, useMembers } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { TOUCH } from '~/lib/theme';
import { useIdempotent } from '~/lib/use-idempotent';

type CompleteResponse = {
	chore: Pick<Chore, 'nextDueAt' | 'assignedMemberId'>;
	completion?: {
		id: string;
		previous: { nextDueAt: string; assignedMemberId: string | null; anchorAt: string };
	};
};

const SAVE_FAILED: Message = { key: 'chores.completion.saveFailed' };

function completionError(code: string): Message {
	return mutationError(
		SAVE_FAILED,
		code,
		{
			chore_already_completed: { key: 'chores.completion.alreadyCompleted' },
			chore_occurrence_changed: { key: 'chores.completion.occurrenceChanged' },
			completion_insert_failed: { key: 'chores.completion.insertFailed' },
		},
		{ key: 'chores.errors.sentence', values: { subject: SAVE_FAILED } },
	);
}

export default function Chores() {
	const t = useT();
	const flat = useFlat();
	const client = useQueryClient();
	const show = useSnackbar();
	const idempotent = useIdempotent();
	const chores = useChores();
	const members = useMembers();
	const [busyId, setBusyId] = useState<string | null>(null);
	const roster = members.data?.members ?? [];

	const reload = () =>
		Promise.all([
			client.invalidateQueries({ queryKey: flatKey(flat, 'chores') }),
			client.invalidateQueries({ queryKey: flatKey(flat, 'dashboard') }),
		]);

	async function complete(chore: Chore) {
		if (busyId) return;
		setBusyId(chore.id);
		const body = {
			expectedNextDueAt: chore.nextDueAt,
			expectedAssignedMemberId: chore.assignedMemberId,
		};
		try {
			const result = await idempotent(chore.id, JSON.stringify(body), (idempotencyKey) =>
				api<CompleteResponse>(flatPath(flat, `chores/${chore.id}/complete`), {
					method: 'POST',
					body: { ...body, completedAt: new Date().toISOString() },
					memberId: flat.memberId,
					idempotencyKey,
				}),
			);
			void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
			client.setQueryData<ChoreListResponse>(
				flatKey(flat, 'chores'),
				(data) =>
					data && {
						...data,
						chores: data.chores.map((item) =>
							item.id === chore.id ? { ...item, ...result.chore } : item,
						),
					},
			);
			show({
				text: doneText(chore.title, result.chore, roster, flat.memberId, t),
				...(result.completion
					? { action: { label: t('shell.ui.undo'), onPress: () => void undo(chore, result) } }
					: {}),
			});
		} catch (error) {
			show({ text: t(completionError(errorCode(error))) });
		} finally {
			setBusyId(null);
			void reload();
		}
	}

	async function undo(chore: Chore, { chore: next, completion }: CompleteResponse) {
		if (!completion) return;
		try {
			await api(flatPath(flat, `chores/${chore.id}/complete/undo`), {
				method: 'POST',
				memberId: flat.memberId,
				body: {
					completionId: completion.id,
					previous: completion.previous,
					expectedNextDueAt: next.nextDueAt,
					expectedAssignedMemberId: next.assignedMemberId,
				},
			});
			show({ text: t('chores.completion.undone', { title: chore.title }) });
		} catch {
			show({ text: t('chores.completion.undoFailed') });
		} finally {
			void reload();
		}
	}

	return (
		<Screen
			title={t('shell.nav.cleaning')}
			queries={[chores]}
			loadError={{ key: 'chores.load.plan' }}
		>
			{() => {
				const groups = groupChoresForPlan(chores.data?.chores ?? [], flat.memberId);
				if (groups.length === 0) {
					return <EmptyState title={t('native.noChores')} hint={t('native.noChoresHint')} />;
				}
				return groups.map((group) => (
					<Section key={group.key} title={t(group.label)}>
						<Card>
							{group.chores.map((chore, index) => (
								<ChoreRow
									key={chore.id}
									chore={chore}
									first={index === 0}
									busy={busyId === chore.id}
									assignee={roster.find((member) => member.id === chore.assignedMemberId)}
									onComplete={() => void complete(chore)}
								/>
							))}
						</Card>
					</Section>
				));
			}}
		</Screen>
	);
}

function doneText(
	title: string,
	next: CompleteResponse['chore'],
	roster: Member[],
	ownId: string,
	t: ReturnType<typeof useT>,
): string {
	const date = formatShortDate(next.nextDueAt, 'Europe/Berlin', locale);
	const assignee = roster.find((member) => member.id === next.assignedMemberId);
	if (!assignee) return t('chores.completion.doneUnassigned', { title, date });
	return t('chores.completion.doneNext', {
		title,
		date,
		name: assignee.name,
		assignee: assignee.id === ownId ? 'self' : 'other',
	});
}

function ChoreRow({
	chore,
	first,
	busy,
	assignee,
	onComplete,
}: {
	chore: Chore;
	first: boolean;
	busy: boolean;
	assignee: Member | undefined;
	onComplete: () => void;
}) {
	const t = useT();
	const flat = useFlat();
	const status = getChoreStatus(chore.nextDueAt);
	const own = assignee?.id === flat.memberId;
	const who = own ? t('chores.row.you') : (assignee?.name ?? t('chores.shared.nobody'));
	return (
		<Row first={first}>
			{assignee ? <Avatar name={assignee.name} /> : <View style={{ width: 28 }} />}
			<View style={{ flex: 1 }}>
				<Typography>{chore.title}</Typography>
				<Typography
					variant="meta"
					color={status.state === 'overdue' ? 'destructiveText' : 'mutedForeground'}
				>
					{[
						who,
						t(status.label),
						t(formatChoreCadence(chore.intervalDays, chore.recurrenceType)),
					].join(' · ')}
				</Typography>
			</View>
			<Pressable
				accessibilityRole="button"
				accessibilityLabel={t(`chores.completeDialog.trigger.${status.action}`, {
					title: chore.title,
				})}
				accessibilityState={{ busy }}
				disabled={busy}
				onPress={onComplete}
				style={{ width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' }}
			>
				{busy ? (
					<ActivityIndicator />
				) : (
					<Icon
						name={{
							ios: 'circle',
							android: 'radio_button_unchecked',
							web: 'radio_button_unchecked',
						}}
						size={26}
						color={own ? 'foreground' : 'mutedForeground'}
					/>
				)}
			</Pressable>
		</Row>
	);
}
