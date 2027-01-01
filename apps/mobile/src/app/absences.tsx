import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { type AbsenceInput, canRemoveAbsence } from '@/features/chores/absence';
import { ExpenseSheet, SheetFallback } from '~/components/expense-sheet';
import { QuietCard } from '~/components/lead';
import { useSnackbar } from '~/components/snackbar';
import {
	Button,
	ErrorText,
	MemberAvatar,
	Row,
	RowWords,
	Tappable,
	Typography,
} from '~/components/ui';
import { confirm } from '~/lib/confirm';
import { shortRange } from '~/lib/day-label';
import { useShownText } from '~/lib/hidden-members';
import { useT } from '~/lib/i18n';
import { useAbsences, useMembers } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { FACE } from '~/lib/theme';
import { useAbsenceActions } from '~/lib/use-absence-actions';
import { useIsOpen } from '~/lib/use-is-open';

/** Who is away now or later, and the way to enter, change or remove it. */
export default function Absences() {
	const t = useT();
	const router = useRouter();
	const query = useAbsences();
	const absences = query.data?.absences;
	return (
		<ExpenseSheet title={t('chores.absence.title')} home="/chores">
			{absences ? (
				<>
					{absences.length === 0 ? (
						<QuietCard thing="suitcase" title={t('chores.absence.emptyTitle')} />
					) : (
						<List absences={absences} />
					)}
					<Typography variant="meta" color="mutedForeground">
						{t('chores.absence.explain')}
					</Typography>
					<Button
						size="large"
						label={t('chores.absence.add')}
						onPress={() => router.navigate('/new-absence')}
					/>
				</>
			) : (
				<SheetFallback
					queries={[query]}
					lead={{ key: 'chores.load.absences' }}
					gone="chores.absence.emptyTitle"
				/>
			)}
		</ExpenseSheet>
	);
}

function List({ absences }: { absences: AbsenceInput[] }) {
	const t = useT();
	const router = useRouter();
	const flat = useFlat();
	const show = useSnackbar();
	const shown = useShownText();
	const isAdmin = useMembers().data?.viewerIsAdmin === true;
	const { remove, busy } = useAbsenceActions();
	const isOpen = useIsOpen();
	const { fontScale } = useWindowDimensions();
	const [removing, setRemoving] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);

	async function drop({ id, memberName: name }: AbsenceInput) {
		setRemoving(id);
		setError(null);
		const answer = await remove(id);
		if (!('refusal' in answer)) return show({ text: t('chores.absence.removedNamed', { name }) });
		const text = t(answer.refusal);
		if (isOpen()) setError(text);
		else show({ text });
	}

	return (
		<View>
			<ErrorText>{error}</ErrorText>
			{absences.map((absence) => {
				const { id, memberId, memberName: name, startDate, endDate } = absence;
				const reason = absence.reason && shown(memberId, absence.reason);
				const range = shortRange(startDate, endDate, flat.timeZone);
				const detail = reason ? t('chores.absence.rangeReason', { range, reason }) : range;
				const mayChange = canRemoveAbsence(absence, flat.memberId, isAdmin);
				return (
					// With large text the button moves below the words.
					<Row key={id} style={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}>
						<Tappable
							accessible
							accessibilityRole={mayChange ? 'button' : undefined}
							accessibilityLabel={
								mayChange
									? t('chores.absence.changeAria', { name, range: detail })
									: `${name}, ${detail}`
							}
							disabled={mayChange && busy}
							onPress={
								mayChange
									? () => router.navigate({ pathname: '/new-absence', params: { id } })
									: undefined
							}
							scale={mayChange ? 0.98 : 1}
							style={{
								flex: 1,
								flexBasis: 180 * fontScale,
								flexDirection: 'row',
								alignItems: 'center',
								gap: 12,
							}}
						>
							<MemberAvatar name={name} size={FACE.row} />
							<RowWords title={name} detail={detail} detailLines={6} />
						</Tappable>
						{mayChange ? (
							<Button
								variant="secondary"
								label={t('chores.absence.remove')}
								accessibilityLabel={t('chores.absence.removeAria', { name, range })}
								busy={busy && removing === id}
								disabled={busy}
								onPress={() =>
									confirm(t, {
										title: t('chores.absence.removeConfirm'),
										body: `${name}, ${range}`,
										action: t('chores.absence.remove'),
										onConfirm: () => void drop(absence),
									})
								}
							/>
						) : null}
					</Row>
				);
			})}
		</View>
	);
}
