'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ErrorBox } from '@/components/app/ErrorBox';
import { EntryField } from '@/components/entry/EntryField';
import { KnownName } from '@/components/entry/KnownName';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { CurrencyRow } from '@/components/wg/CurrencyRow';
import { NAME_MAX, type StartField, WG_NAME_MAX } from './start-flow';

interface CreateStepProps {
	wgName: string;
	onWgNameChange: (value: string) => void;
	currency: string;
	onCurrencyChange: (currency: string) => void;
	creatorName: string;
	/** True once the account-name lookup has answered; the name row waits for it so it does not jump. */
	nameSettled: boolean;
	onCreatorNameChange: (value: string) => void;
	error: string | null;
	invalidField: StartField | null;
	clearError: () => void;
	busy: boolean;
	onSubmit: () => void;
}

export function CreateStep({
	wgName,
	onWgNameChange,
	currency,
	onCurrencyChange,
	creatorName,
	nameSettled,
	onCreatorNameChange,
	error,
	invalidField,
	clearError,
	busy,
	onSubmit,
}: CreateStepProps) {
	const t = useTranslations('entry.start');
	// A known name needs no field: only the flat name is asked, the name opens on request or on an error.
	const [editingName, setEditingName] = useState(false);
	const hasName = creatorName.trim() !== '';
	const showNameField = editingName || invalidField === 'creatorName' || (nameSettled && !hasName);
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
					id="wg-name"
					label={t('flatName')}
					placeholder={t('flatNamePlaceholder')}
					value={wgName}
					onChange={(event) => {
						if (error) clearError();
						onWgNameChange(event.target.value);
					}}
					maxLength={WG_NAME_MAX}
					autoComplete="organization"
					autoFocus
					required
					error={invalidField === 'wgName' ? error : null}
					enterKeyHint={showNameField ? 'next' : 'done'}
				/>
				{showNameField ? (
					<EntryField
						id="creator-name"
						label={t('displayName')}
						placeholder={t('displayNamePlaceholder')}
						value={creatorName}
						onChange={(event) => {
							setEditingName(true);
							if (error) clearError();
							onCreatorNameChange(event.target.value);
						}}
						maxLength={NAME_MAX}
						autoComplete="given-name"
						autoFocus={editingName}
						required
						error={invalidField === 'creatorName' ? error : null}
						enterKeyHint="done"
					/>
				) : hasName ? (
					<KnownName
						name={creatorName.trim()}
						onEdit={() => setEditingName(true)}
						disabled={busy}
					/>
				) : (
					<Skeleton className="h-12 w-full rounded-full" />
				)}
				<CurrencyRow
					id="wg-currency"
					label={t('currency')}
					value={currency}
					onChange={onCurrencyChange}
					disabled={busy}
				/>
			</FieldGroup>
			{error && !invalidField && <ErrorBox id="create-wg-form-error">{error}</ErrorBox>}
			<Button type="submit" variant="plate" size="lg" disabled={busy}>
				{busy && <Spinner data-icon="inline-start" aria-hidden />}
				{busy ? t('creating') : t('create')}
			</Button>
		</form>
	);
}
