import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CheckIcon } from '@/components/ui/icons';
import {
	LEAD_CARD,
	LEAD_TITLE,
	LEAD_WORDS,
	LeadPhoto,
	PersonPanel,
} from '@/components/wg/lead-card';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { cn } from '@/shared/lib/cn';
import { TickRow } from './parts';

/** Whose turn it is; done once, it is the next person's. */
export function ChoresPreview() {
	const t = useTranslations('entry.preview.chores');
	const [done, setDone] = useState(false);
	const [ticked, setTicked] = useState<readonly string[]>([]);
	const toggle = (task: string) =>
		setTicked((now) => (now.includes(task) ? now.filter((id) => id !== task) : [...now, task]));
	return (
		<>
			<PersonPanel name="Lea" done={done}>
				<div className={cn(LEAD_CARD, 'items-start justify-center')}>
					<h3 className={cn(LEAD_TITLE, LEAD_WORDS)}>{t('kitchen')}</h3>
					<p
						key={String(done)}
						aria-live="polite"
						className="mt-3 flex max-w-[58%] items-center gap-3 text-meta motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-300 @max-[14rem]:max-w-full"
					>
						<span className="relative">
							<MemberAvatar name="Lea" size={32} />
							{done && (
								<CheckIcon
									aria-hidden
									strokeWidth={3.5}
									className="absolute -right-1.5 -bottom-1 size-5 rounded-full bg-[#17181a] p-1 text-white motion-safe:animate-story-check"
								/>
							)}
						</span>
						<span className="min-w-0">
							<b className="block font-bold">{done ? t('done', { name: 'Lea' }) : 'Lea'}</b>
							{done ? t('next', { name: 'Emma' }) : t('today')}
						</span>
					</p>
					<Button type="button" onClick={() => setDone(!done)} className="mt-4">
						{done ? t('undo') : t('markDone')}
					</Button>
					<LeadPhoto
						key={`thing-${done}`}
						thing="dishes"
						className="motion-safe:animate-story-thing"
					/>
				</div>
			</PersonPanel>
			<ul className="-mx-5 flex flex-col">
				<TickRow
					thing="trashbag"
					title={t('trash')}
					detail={`Emma, ${t('tomorrow')}`}
					checked={ticked.includes('trash')}
					onToggle={() => toggle('trash')}
				/>
				<TickRow
					thing="spray"
					title={t('bathroom')}
					detail={`Mika, ${t('friday')}`}
					checked={ticked.includes('bathroom')}
					onToggle={() => toggle('bathroom')}
				/>
			</ul>
		</>
	);
}
