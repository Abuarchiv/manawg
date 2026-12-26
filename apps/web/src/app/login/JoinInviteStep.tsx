'use client';

import { useTranslations } from 'next-intl';
import { EntryField } from '@/components/entry/EntryField';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import type { StartField } from './start-flow';

interface JoinInviteStepProps {
	/** Origin of this instance, resolved on the server, for the example link in the field. */
	appOrigin: string;
	inviteLink: string;
	onInviteLinkChange: (value: string) => void;
	error: string | null;
	invalidField: StartField | null;
	clearError: () => void;
	onSubmit: () => void;
}

export function JoinInviteStep({
	appOrigin,
	inviteLink,
	onInviteLinkChange,
	error,
	invalidField,
	clearError,
	onSubmit,
}: JoinInviteStepProps) {
	const t = useTranslations('entry.start');
	return (
		<form
			noValidate
			onSubmit={(event) => {
				event.preventDefault();
				onSubmit();
			}}
			className="flex flex-col gap-6"
		>
			<FieldGroup>
				<EntryField
					id="invite-link"
					label={t('inviteLink')}
					hint={t('inviteLinkHint')}
					type="text"
					value={inviteLink}
					onChange={(event) => {
						onInviteLinkChange(event.target.value);
						if (error) clearError();
					}}
					required
					autoFocus
					autoComplete="off"
					autoCapitalize="none"
					autoCorrect="off"
					spellCheck={false}
					inputMode="url"
					enterKeyHint="go"
					placeholder={t('inviteLinkPlaceholder', { origin: appOrigin })}
					error={invalidField === 'inviteLink' ? error : null}
				/>
			</FieldGroup>
			<Button type="submit" variant="plate" size="lg">
				{t('openInvite')}
			</Button>
		</form>
	);
}
