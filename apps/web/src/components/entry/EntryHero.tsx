import { useTranslations } from 'next-intl';
import { Headline } from '@/components/entry/EntryStage';
import { StagePhoto } from '@/components/entry/StagePhoto';

/**
 * What the app is about in one sentence, over the house of the website. The picture makes way for
 * the install prompt, and on a very low screen for the main button.
 */
export function EntryHero() {
	const title = useTranslations('entry.hero')('title');
	return (
		<>
			<Headline wide size={title}>
				{title}
			</Headline>
			<div className="relative min-h-[max(3.5rem,13rem-var(--install-prompt-space,0px))] flex-1 @max-[14rem]:min-h-32 [@media(max-height:600px)]:min-h-20">
				<StagePhoto picture="house" />
			</div>
		</>
	);
}
