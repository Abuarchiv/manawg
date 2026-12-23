'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { CrownIcon, InviteIcon } from '@/components/ui/icons';
import { PersonField, PersonStrip } from '@/components/wg/PersonStrip';
import { Group } from '@/components/wg/settings/rows';
import { useWg } from '@/components/wg/WgContextProvider';
import { cn } from '@/shared/lib/cn';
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
					className="min-h-11 bg-yellow/35 px-4 text-meta hover:bg-yellow/35 active:bg-yellow/60"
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
								<span className="min-h-5">
									{member.isAdmin && (
										<>
											<CrownIcon className="size-5" aria-hidden />
											<span className="sr-only">{t('admin')}</span>
										</>
									)}
								</span>
								<span
									className={cn(
										member.name.length > 6 ? 'text-xl' : 'text-[2.25rem]',
										'line-clamp-2 w-full pb-[0.1em] leading-none font-cut hyphens-auto [overflow-wrap:anywhere]',
									)}
								>
									{member.name}
								</span>
							</PersonField>
						))}
					</PersonStrip>
				)}
			</div>
		</Group>
	);
}
