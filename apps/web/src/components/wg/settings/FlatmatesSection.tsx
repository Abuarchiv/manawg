'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { CrownIcon, InviteIcon } from '@/components/ui/icons';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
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
					<ul aria-label={t('label')} className="flex flex-wrap gap-2">
						{others.map((member) => (
							// Growing spreads a short row over the width and keeps the last one on the left edge.
							<li key={member.id} className="min-w-0 grow">
								<button
									type="button"
									onClick={(event) => {
										// Safari gives a tapped button no focus, and the sheet hands it back on closing.
										event.currentTarget.focus({ preventScroll: true });
										onOpen(member.id);
									}}
									className="flex min-h-[46px] max-w-full items-center gap-1.5 rounded-[23px_12px_12px_23px] text-left outline-none [@media(any-hover:hover)]:focus-visible:ring-3 [@media(any-hover:hover)]:focus-visible:ring-ring [@media(any-hover:hover)]:focus-visible:ring-offset-2 [@media(any-hover:hover)]:focus-visible:ring-offset-background motion-safe:transition-[scale] motion-safe:duration-150 motion-safe:active:scale-[0.94]"
								>
									<span className="relative flex shrink-0">
										<MemberAvatar name={member.name} size={46} />
										{member.isAdmin && (
											<span className="absolute -right-1 -bottom-1 flex size-[20px] items-center justify-center rounded-full bg-background">
												<CrownIcon className="size-[13px]" aria-hidden />
												<span className="sr-only">{t('admin')}</span>
											</span>
										)}
									</span>
									<span className="min-w-0 text-sm font-semibold [overflow-wrap:anywhere]">
										{member.name}
									</span>
								</button>
							</li>
						))}
					</ul>
				)}
			</div>
		</Group>
	);
}
