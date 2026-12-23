'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Stage } from '@/components/wg/Stage';
import { useWg } from '@/components/wg/WgContextProvider';
import { cn } from '@/shared/lib/cn';
import { MEMBER_NAME_MAX_LENGTH, WG_NAME_MAX_LENGTH } from '@/shared/lib/limits';
import { KeyRing } from './KeyRing';
import styles from './key-ring.module.css';
import { BESIDE_KEYS, StageName } from './StageName';
import { useRename } from './use-rename';

/** Top of the settings: your role, your name and the name of the flat, and your key to it. */
export function SettingsStage() {
	const t = useTranslations('settings');
	const { wg, identity, isAdmin } = useWg();
	const { renameMember, renameWg } = useRename();
	const [editing, setEditing] = useState<'member' | 'wg' | null>(null);
	const [typed, setTyped] = useState('');

	return (
		<Stage>
			<div
				className={cn('@container relative flex min-h-36 flex-col items-start pt-5', styles.names)}
			>
				<KeyRing
					name={(editing === 'member' && typed.trim()) || identity.name}
					tucked={editing !== null}
				/>
				{editing !== 'member' && (
					<p className="text-meta font-semibold text-foreground/75">
						{t(isAdmin ? 'people.admin' : 'people.member')}
					</p>
				)}
				<StageName
					id="member-name"
					value={identity.name}
					label={t('memberName.label')}
					edit={t('memberName.edit')}
					hint={t('memberName.mentionsHint')}
					savedText={t('memberName.saved')}
					maxLength={MEMBER_NAME_MAX_LENGTH}
					save={renameMember}
					editing={editing === 'member'}
					onEditing={(on) => setEditing(on ? 'member' : null)}
					locked={editing === 'wg'}
					onType={setTyped}
					large
				/>
				{editing !== 'member' &&
					(isAdmin ? (
						<StageName
							id="wg-name"
							value={wg.name}
							label={t('wgName.label')}
							edit={t('wgName.edit')}
							savedText={t('wgName.saved')}
							maxLength={WG_NAME_MAX_LENGTH}
							save={renameWg}
							editing={editing === 'wg'}
							onEditing={(on) => setEditing(on ? 'wg' : null)}
						/>
					) : (
						<p className={cn('flex min-h-11 items-center text-base font-medium', BESIDE_KEYS)}>
							{wg.name}
						</p>
					))}
			</div>
		</Stage>
	);
}
