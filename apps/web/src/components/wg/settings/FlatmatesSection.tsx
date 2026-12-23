'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { InviteIcon } from '@/components/ui/icons';
import { PersonField, PersonStrip } from '@/components/wg/PersonStrip';
import { Group } from '@/components/wg/settings/rows';
import { useWg } from '@/components/wg/WgContextProvider';
import { FLATMATES_ID } from './MemberSheet';

/** The others in the flat, one tap away from their sheet. You are on the stage above. */
export function FlatmatesSection({
	onInvite,
	onOpen,
}: {
	onInvite: () => void;
	onOpen: (memberId: string) => void;
}) {
	const t = useTranslations('settings.people');
	const { members, identity } = useWg();
	const others = members.filter((member) => member.active && member.id !== identity.memberId);

	return (
		<Group
			title={t('title')}
			action={
				<Button
					type="button"
					variant="secondary"
					className="min-h-11 px-4 text-meta"
					onClick={onInvite}
				>
					<InviteIcon className="size-5" aria-hidden />
					{t('invite')}
				</Button>
			}
		>
			<div id={FLATMATES_ID} tabIndex={-1} className="outline-none">
				{others.length === 0 ? (
					<p className="text-body text-muted-foreground">{t('alone')}</p>
				) : (
					<PersonStrip label={t('label')}>
						{others.map((member) => (
							<PersonField key={member.id} name={member.name} onOpen={() => onOpen(member.id)}>
								<span className="flex w-full min-w-0 flex-col text-sm leading-tight font-medium">
									<span className="line-clamp-2 hyphens-auto [overflow-wrap:anywhere]">
										{member.name}
									</span>
									{member.isAdmin && (
										<span className="text-xs font-normal text-muted-foreground">{t('admin')}</span>
									)}
								</span>
							</PersonField>
						))}
					</PersonStrip>
				)}
			</div>
		</Group>
	);
}
