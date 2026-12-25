import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ChevronLeftIcon } from '@/components/ui/icons';
import { cn } from '@/shared/lib/cn';
import { IMPORT_STEPS } from './import-wizard-types';

const BACK =
	'glass pointer-events-auto flex h-[44px] shrink-0 items-center justify-center rounded-full';

interface ImportHeaderProps {
	stepNumber: number;
	/** One step back, in a word; without it the arrow leads out to the expenses. */
	onBack: (() => void) | null;
	leaveHref: string;
	/** Decides whether the way out may be taken; cancels the click otherwise. */
	onLeave: (event: React.MouseEvent) => void;
	disabled: boolean;
}

/**
 * Way back, title and progress. It lies in the app header's own row, which is empty on this page:
 * only the wizard knows whether back means one step or out.
 */
export function ImportHeader({
	stepNumber,
	onBack,
	leaveHref,
	onLeave,
	disabled,
}: ImportHeaderProps) {
	const t = useTranslations('expenses-import');
	return (
		<>
			<div className="@container pointer-events-none sticky top-[calc(env(safe-area-inset-top,0px)+var(--banner-stack-height,0px))] z-20 -mx-1 -mt-[var(--app-header-height,3.625rem)] flex h-[var(--app-header-height,3.625rem)] items-center gap-[10px] pt-2 pr-[118px] pb-1.5">
				{onBack ? (
					<button
						type="button"
						tabIndex={0}
						className={cn(BACK, 'px-4 text-sm font-semibold disabled:opacity-50')}
						disabled={disabled}
						onClick={onBack}
					>
						{t('actions.back')}
					</button>
				) : (
					<Link
						href={leaveHref}
						aria-label={t('back')}
						className={cn(BACK, 'w-[44px]')}
						aria-disabled={disabled || undefined}
						tabIndex={disabled ? -1 : undefined}
						onClick={onLeave}
					>
						<ChevronLeftIcon aria-hidden className="size-[24px]" />
					</Link>
				)}
				<h1
					aria-label={t('title')}
					className={cn(
						'min-w-0 truncate leading-tight font-bold',
						// Beside the word there is less room; with very large text the word needs all of it.
						onBack
							? 'text-[min(1.75rem,calc((100vw-2rem-222px)/3.6))] @max-[10rem]:sr-only'
							: 'text-[min(1.75rem,calc((100vw-2rem-172px)/4.3))]',
					)}
				>
					{t('shortTitle')}
				</h1>
			</div>
			<div className="flex flex-wrap items-center gap-x-3 gap-y-2">
				<div
					role="progressbar"
					aria-label={t('progressAria', { step: String(stepNumber) })}
					aria-valuemin={1}
					aria-valuemax={IMPORT_STEPS.length}
					aria-valuenow={stepNumber}
					className="flex min-w-32 flex-1 gap-1.5"
				>
					{IMPORT_STEPS.map((step, index) => (
						<span
							key={step}
							className={cn(
								'h-1.5 flex-1 rounded-full transition-colors duration-300',
								index < stepNumber ? 'bg-primary' : 'bg-secondary',
							)}
						/>
					))}
				</div>
				<p className="text-meta text-muted-foreground">
					{t('stepOf', { step: String(stepNumber) })}
				</p>
			</div>
		</>
	);
}
