import { useTranslations } from 'next-intl';
import { Headline } from '@/components/entry/EntryStage';
import { PhotoRoom, StagePhoto } from '@/components/entry/StagePhoto';

/**
 * What the app is about in one sentence, over the things a flat shares. The still life grows and
 * shrinks with the room between the sentence and the sheet, and makes way for the install prompt.
 */
export function EntryHero() {
	const title = useTranslations('entry.hero')('title');
	return (
		<>
			<Headline wide size={title}>
				{title}
			</Headline>
			<div className="relative min-h-[max(3.5rem,13rem-var(--install-prompt-space,0px))] flex-1 @max-[14rem]:min-h-32">
				<PhotoRoom>
					<StagePhoto
						picture="tote"
						className="bottom-[-4.5rem] left-[-2.75rem]"
						style={{ height: 'min(25rem, 82cqh + 4.5rem)' }}
					/>
					<StagePhoto
						picture="dishes"
						delay={90}
						className="right-[-2.25rem] bottom-[-4.25rem]"
						style={{ height: 'min(14rem, 37cqh + 4.25rem)' }}
					/>
					<StagePhoto
						picture="keys"
						delay={180}
						className="right-[0.5rem] bottom-[min(8.5rem,35cqh)]"
						style={{ height: 'min(12rem, 51cqh)' }}
					/>
				</PhotoRoom>
			</div>
		</>
	);
}
