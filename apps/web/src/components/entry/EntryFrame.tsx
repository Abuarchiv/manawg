import { useTranslations } from 'next-intl';
import type { ReactNode, Ref } from 'react';
import { ENTRY_PAGE, EntryStage, Headline, STAGE_COLUMN } from '@/components/entry/EntryStage';
import { StageSheet } from '@/components/wg/Stage';
import { cn } from '@/shared/lib/cn';
import type { StagePicture } from './StagePhoto';

/**
 * Page outside a flat: the title large on the yellow stage with one photo, everything to read or do
 * on the white sheet over it. The sheet ends at the bottom of the screen, so its main action is in
 * reach of the thumb.
 */
export function EntryFrame({
	title,
	lead,
	sizeOf,
	description,
	photo,
	tall = false,
	photoOverlay,
	backHref = '/',
	backLabel,
	onBack,
	backDisabled = false,
	headingId,
	stage,
	mainRef,
	children,
}: {
	title: ReactNode;
	/** Small line above the title. */
	lead?: ReactNode;
	/** Text that decides the size of a `title` that is not a plain string. */
	sizeOf?: string;
	description?: string | undefined;
	photo: StagePicture;
	tall?: boolean;
	photoOverlay?: ReactNode;
	backHref?: string;
	backLabel?: string;
	/** Step back within the page. */
	onBack?: (() => void) | undefined;
	backDisabled?: boolean;
	headingId?: string;
	/** More on the stage, below the title. */
	stage?: ReactNode;
	mainRef?: Ref<HTMLElement>;
	children: ReactNode;
}) {
	const t = useTranslations('entry.frame');
	const shell = useTranslations('shell');
	return (
		<main
			ref={mainRef}
			id="main"
			tabIndex={-1}
			className={cn('min-h-svh w-full bg-background focus:outline-none', ENTRY_PAGE, STAGE_COLUMN)}
		>
			<EntryStage
				home={{ href: backHref, label: backLabel ?? t('home') }}
				back={onBack && { label: shell('back'), onClick: onBack, disabled: backDisabled }}
				photo={photo}
				tall={tall}
				photoOverlay={photoOverlay}
			>
				{lead}
				<Headline
					id={headingId}
					wide={tall}
					size={sizeOf ?? (typeof title === 'string' ? title : '')}
				>
					{title}
				</Headline>
				{stage}
			</EntryStage>
			<StageSheet className="gap-6 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]">
				{description && <p className="text-body text-pretty">{description}</p>}
				{children}
			</StageSheet>
		</main>
	);
}
