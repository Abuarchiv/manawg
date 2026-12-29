import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Switch, useWindowDimensions, View } from 'react-native';
import { rebaseAnnouncementEdit } from '@/features/announcements/announcement-edits';
import {
	announcementCreateError,
	announcementEditError,
} from '@/features/announcements/announcement-errors';
import { ANNOUNCEMENT_KINDS } from '@/features/announcements/announcement-workflow';
import type {
	Announcement,
	AnnouncementKind,
} from '@/features/announcements/components/announcement-types';
import { CONTENT_MAX } from '@/features/announcements/constants';
import { FLAT_INFO, withoutEmptyFields } from '@/features/announcements/flat-info';
import { SHEET_BODY, Sheet } from '~/components/sheet';
import { useSnackbar } from '~/components/snackbar';
import { ThingTile } from '~/components/thing';
import { Button, Chip, ErrorText, Field, Labelled, Row, RowWords } from '~/components/ui';
import { api, errorCode } from '~/lib/api';
import { writeError } from '~/lib/api-errors';
import { useKeepEntries } from '~/lib/confirm';
import { errorFeedback, successFeedback } from '~/lib/haptics';
import { useT } from '~/lib/i18n';
import { sameBody } from '~/lib/idempotent';
import { type Board, flatKey, flatPath, useBoard } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { FACE, useColors } from '~/lib/theme';
import { useIdempotent } from '~/lib/use-idempotent';
import { useIsOpen } from '~/lib/use-is-open';

/** A new post, or with an `id` the change of one. */
export default function PostForm() {
	const { id } = useLocalSearchParams<{ id?: string }>();
	const post = useBoard().data?.announcements.find((item) => item.id === id);
	return <Form key={id} {...(post ? { post } : {})} />;
}

function Form({ post }: { post?: Announcement }) {
	const t = useT();
	const router = useRouter();
	const colors = useColors();
	const flat = useFlat();
	const client = useQueryClient();
	const idempotent = useIdempotent();
	const show = useSnackbar();
	const isOpen = useIsOpen();
	const { fontScale } = useWindowDimensions();
	// The version the form was opened on, so the server can tell that someone else changed the post
	// meanwhile; after that refusal it is the current one, and what was entered stays.
	const [base, setBase] = useState(post);
	const [content, setContent] = useState(post?.content ?? '');
	const [chosenKind, setKind] = useState<AnnouncementKind | null>(post?.kind ?? null);
	// Until a kind is picked by hand, a question mark at the end makes it a question, as on the web.
	const kind = chosenKind ?? (content.trimEnd().endsWith('?') ? 'question' : 'info');
	const [pinned, setPinned] = useState(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const templates = FLAT_INFO.map(({ id, thing }) => ({
		id,
		thing,
		label: t(`pinboard.info.${id}.label`),
		text: t(`pinboard.info.${id}.text`),
	}));
	const text = withoutEmptyFields(
		content,
		templates.map((template) => template.text),
	);
	const changed = base ? content.trim() !== base.content.trim() || kind !== base.kind : text !== '';
	useKeepEntries(!busy && changed);

	const key = flatKey(flat, 'announcements');

	async function send() {
		if (!base) {
			const body = { content: text, kind, pinned };
			await idempotent('create', sameBody(body), (idempotencyKey) =>
				api(flatPath(flat, 'announcements'), {
					method: 'POST',
					body,
					memberId: flat.memberId,
					idempotencyKey,
				}),
			);
			return;
		}
		await api(flatPath(flat, `announcements/${base.id}`), {
			method: 'PATCH',
			body: {
				...(text === base.content.trim() ? {} : { content: text }),
				...(kind === base.kind ? {} : { kind }),
				...(base.updatedAt ? { expectedUpdatedAt: base.updatedAt } : {}),
			},
			memberId: flat.memberId,
		});
	}

	async function save() {
		show(null);
		if (!text) {
			errorFeedback();
			return setError(t('pinboard.errors.contentInvalid', { max: CONTENT_MAX }));
		}
		if (!changed) return router.back();
		setBusy(true);
		setError(null);
		try {
			await send();
			successFeedback();
			await client.invalidateQueries({ queryKey: key });
			if (isOpen()) router.back();
			if (!base) show({ text: t('pinboard.notices.published') });
		} catch (cause) {
			const code = errorCode(cause);
			errorFeedback();
			const refusal = t(
				writeError(code, base ? announcementEditError(code) : announcementCreateError(code)),
			);
			if (!isOpen()) return show({ text: refusal });
			if (base && code === 'announcement_changed') {
				await client.invalidateQueries({ queryKey: key });
				const latest = client
					.getQueryData<Board>(key)
					?.announcements.find((item) => item.id === base.id);
				if (latest) {
					const next = rebaseAnnouncementEdit(base, latest, { content, kind });
					setContent(next.content);
					setKind(next.kind);
					setBase(latest);
				}
			}
			setError(refusal);
			setBusy(false);
		}
	}

	return (
		<Sheet
			title={t(base ? 'pinboard.edit.title' : 'pinboard.composer.title')}
			close={t('native.cancel')}
			footer={
				<View style={{ gap: 12 }}>
					<ErrorText>{error}</ErrorText>
					<Button
						size="large"
						label={t(base ? 'pinboard.edit.save' : 'pinboard.composer.post')}
						incomplete={!text}
						busy={busy}
						onPress={() => void save()}
					/>
				</View>
			}
		>
			<ScrollView
				keyboardShouldPersistTaps="handled"
				keyboardDismissMode="on-drag"
				contentContainerStyle={SHEET_BODY}
			>
				<Field
					label={t('pinboard.fields.text')}
					placeholder={t(`pinboard.fields.placeholder.${kind}`)}
					value={content}
					onChangeText={(next) => {
						setContent(next);
						setError(null);
					}}
					maxLength={CONTENT_MAX}
					multiline
					autoFocus
					style={{
						// Room for two lines, which the hint of an empty field takes up in some languages.
						minHeight: Math.max(88, 28 + 48 * fontScale),
						maxHeight: 280,
						paddingVertical: 12,
						textAlignVertical: 'top',
					}}
				/>
				<Labelled label={t('pinboard.fields.kind')}>
					<View
						accessibilityRole="radiogroup"
						style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}
					>
						{ANNOUNCEMENT_KINDS.map((option) => (
							<Chip
								key={option}
								label={t(`pinboard.kind.${option}`)}
								selected={option === kind}
								onPress={() => setKind(option)}
							/>
						))}
					</View>
				</Labelled>
				{!base && kind === 'info' && !content.trim() ? (
					<Labelled label={t('pinboard.info.legend')}>
						<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
							{templates.map((template) => (
								<Button
									key={template.id}
									variant="secondary"
									label={template.label}
									leading={<ThingTile thing={template.thing} size={FACE.picture + 4} />}
									onPress={() => {
										setContent(template.text);
										setPinned(true);
									}}
								/>
							))}
						</View>
					</Labelled>
				) : null}
				{base ? null : (
					<Row checked={pinned} onPress={() => setPinned((value) => !value)}>
						<RowWords
							title={t('pinboard.composer.pin')}
							detail={t('pinboard.composer.pinnedHint')}
						/>
						<View
							pointerEvents="none"
							accessibilityElementsHidden
							importantForAccessibility="no-hide-descendants"
						>
							<Switch
								value={pinned}
								trackColor={{ false: colors.input, true: colors.brand }}
								ios_backgroundColor={colors.input}
								thumbColor="#ffffff"
							/>
						</View>
					</Row>
				)}
			</ScrollView>
		</Sheet>
	);
}
