import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CheckIcon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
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
			<div className="@container">
				<div className="relative isolate flex min-h-56 flex-col items-start overflow-hidden rounded-2xl bg-post-chore px-5 pt-4.5 pb-5 text-on-post-chore">
					<h3 className="max-w-[62%] text-[length:min(2.25rem,11cqw)] leading-none font-extrabold tracking-[-0.045em] @max-[14rem]:max-w-full">
						{t('kitchen')}
					</h3>
					<p
						key={String(done)}
						aria-live="polite"
						className="mt-3 flex max-w-[62%] items-center gap-2.5 text-body font-medium motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-300 @max-[14rem]:max-w-full"
					>
						<span className="relative">
							<MemberAvatar name="Lea" size={40} />
							{done && (
								<CheckIcon
									aria-hidden
									strokeWidth={3.5}
									className="absolute -right-1.5 -bottom-1 size-5 rounded-full bg-yellow p-1 text-on-yellow motion-safe:animate-story-check"
								/>
							)}
						</span>
						<span className="min-w-0">
							<b className="block font-bold">{done ? t('done', { name: 'Lea' }) : 'Lea'}</b>
							{done ? t('next', { name: 'Emma' }) : t('today')}
						</span>
					</p>
					<Button
						type="button"
						variant="secondary"
						onClick={() => setDone(!done)}
						className="mt-auto bg-white/75 text-[#17181a] hover:bg-white/90 active:bg-white"
					>
						{done ? t('undo') : t('markDone')}
					</Button>
					<span
						key={`thing-${done}`}
						aria-hidden
						className="absolute -right-8 -bottom-5 -z-10 @max-[14rem]:hidden motion-safe:animate-story-thing"
					>
						<ThingPhoto thing="dishes" box={196} className="thing-shadow" />
					</span>
				</div>
			</div>
			<ul className="-mx-5 flex flex-col">
				<TickRow
					thing="trashbag"
					person="Emma"
					title={t('trash')}
					detail={`Emma, ${t('tomorrow')}`}
					checked={ticked.includes('trash')}
					onToggle={() => toggle('trash')}
				/>
				<TickRow
					thing="spray"
					person="Mika"
					title={t('bathroom')}
					detail={`Mika, ${t('friday')}`}
					checked={ticked.includes('bathroom')}
					onToggle={() => toggle('bathroom')}
				/>
			</ul>
		</>
	);
}
