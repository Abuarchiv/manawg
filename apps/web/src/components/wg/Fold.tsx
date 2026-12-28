'use client';

import { type ReactNode, useId, useState } from 'react';
import { ChevronDownIcon, ChevronRightIcon } from '@/components/ui/icons';
import { cn } from '@/shared/lib/cn';

const ROW =
	'flex min-h-11 w-full items-center gap-2 rounded-2xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]';
const ASIDE = 'ml-auto text-meta font-normal tracking-normal text-muted-foreground';

/**
 * What is over or rarely needed, behind one row: its name, how much there is, and a chevron. A tap
 * shows it in place. The only way to hide a part of a page, so it looks and works the same everywhere.
 */
export function Fold({
	title,
	aside,
	action,
	folds = true,
	wanted = false,
	open,
	onOpenChange,
	children,
}: {
	title: ReactNode;
	/** A glimpse of what is inside, only while it is closed: photos, faces or a number. */
	aside?: ReactNode;
	/** What can be done with all of it, only while it is open. */
	action?: ReactNode;
	/** So few entries that hiding them would save nothing: they stay in sight below a plain heading. */
	folds?: boolean;
	/** A link leads to something inside: it opens, and stays open once the link has done its work. */
	wanted?: boolean;
	open?: boolean | undefined;
	onOpenChange?: (open: boolean) => void;
	children: ReactNode;
}) {
	const bodyId = useId();
	const [ownOpen, setOwnOpen] = useState(wanted);
	const [wasWanted, setWasWanted] = useState(wanted);
	if (wanted !== wasWanted) {
		setWasWanted(wanted);
		if (wanted) setOwnOpen(true);
	}
	// One more entry must not hide the few that were in sight.
	const [wasFolding, setWasFolding] = useState(folds);
	if (folds !== wasFolding) {
		setWasFolding(folds);
		if (folds) setOwnOpen(true);
	}
	const shown = (open ?? ownOpen) || !folds;
	return (
		<section className="flex min-w-0 flex-col">
			<div className="flex min-h-11 items-center justify-between gap-x-3">
				{folds ? (
					<h2 className="min-w-0 flex-1">
						<button
							type="button"
							tabIndex={0}
							aria-expanded={shown}
							aria-controls={bodyId}
							onClick={() => {
								setOwnOpen(!shown);
								onOpenChange?.(!shown);
							}}
							className={cn(ROW, 'flex-wrap gap-y-0')}
						>
							{/* With large text the number moves below the name instead of squeezing it. */}
							<span className="flex max-w-full min-w-0 items-center gap-2">
								<span className="min-w-0 hyphens-auto [overflow-wrap:anywhere]">{title}</span>
								<ChevronDownIcon
									aria-hidden
									className={cn(
										'size-5 shrink-0 text-muted-foreground motion-safe:transition-transform motion-safe:duration-200',
										shown && 'rotate-180',
									)}
								/>
							</span>
							{!shown && aside && <span className={cn(ASIDE, 'shrink-0')}>{aside}</span>}
						</button>
					</h2>
				) : (
					<h2 className="min-w-0 hyphens-auto [overflow-wrap:anywhere]">{title}</h2>
				)}
				{shown && action}
			</div>
			<div
				id={bodyId}
				className={cn(
					folds &&
						'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-2 motion-safe:duration-200',
				)}
			>
				{shown && children}
			</div>
		</section>
	);
}

/** The same row for what needs a sheet of its own: a tap opens it. */
export function OpenRow({
	title,
	aside,
	onOpen,
}: {
	title: string;
	/** The most important part of what the sheet says. */
	aside?: ReactNode;
	onOpen: () => void;
}) {
	const id = useId();
	return (
		<h2>
			<button
				type="button"
				tabIndex={0}
				aria-haspopup="dialog"
				aria-labelledby={id}
				aria-describedby={aside ? `${id}-aside` : undefined}
				onClick={onOpen}
				className={ROW}
			>
				<span id={id} className="min-w-0 hyphens-auto">
					{title}
				</span>
				{aside && (
					<span
						id={`${id}-aside`}
						className={cn(ASIDE, 'min-w-20 flex-1 basis-0 text-right text-pretty')}
					>
						{aside}
					</span>
				)}
				<ChevronRightIcon
					aria-hidden
					className={cn('size-5 shrink-0 text-muted-foreground', !aside && 'ml-auto')}
				/>
			</button>
		</h2>
	);
}
