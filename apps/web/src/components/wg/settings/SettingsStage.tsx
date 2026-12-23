'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { Stage } from '@/components/wg/Stage';
import { useWg } from '@/components/wg/WgContextProvider';
import { cn } from '@/shared/lib/cn';
import { MEMBER_NAME_MAX_LENGTH, WG_NAME_MAX_LENGTH } from '@/shared/lib/limits';
import { BESIDE_FACE, StageName } from './StageName';
import { useRename } from './use-rename';

/** Top of the settings: your name, the name of the flat and your role, and your face. */
export function SettingsStage() {
	const t = useTranslations('settings');
	const { wg, identity, isAdmin } = useWg();
	const { renameMember, renameWg } = useRename();
	const [editing, setEditing] = useState<'member' | 'wg' | null>(null);

	return (
		<Stage>
			<div
				className={
					'@container relative flex min-h-26 flex-col items-start pt-1 *:[--face-room:100px] @max-[17rem]:*:[--face-room:0px]'
				}
			>
				{editing === null && (
					<MemberAvatar
						name={identity.name}
						size={84}
						className="absolute top-2 right-0 @max-[17rem]:hidden"
					/>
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
						<p className={cn('flex min-h-11 items-center text-base font-medium', BESIDE_FACE)}>
							{wg.name}
						</p>
					))}
				{editing === null && (
					<p className="text-meta font-semibold text-foreground/75">
						{t(isAdmin ? 'people.admin' : 'people.member')}
					</p>
				)}
			</div>
		</Stage>
	);
}
