import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';
import { Stage, StageSheet } from '@/components/wg/Stage';

/** The start page before its first answer, with everything where it will stay. */
export function StartSkeleton() {
	const t = useTranslations('home.stage');
	const onStage = 'bg-foreground/10';
	return (
		<output aria-label={t('loading')} aria-live="polite" aria-busy="true" className="block">
			<Stage className="min-h-18 flex-row items-center gap-3">
				<Skeleton className={`h-17 w-14 shrink-0 rounded-3xl ${onStage}`} />
				{/* Wraps like the real stage: on a narrow phone the button stands below the words. */}
				<span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2.5">
					<span className="flex flex-[1_1_9rem] flex-col gap-2">
						<Skeleton className={`h-4 w-4/5 ${onStage}`} />
						<Skeleton className={`h-6 w-full max-w-40 ${onStage}`} />
					</span>
					<Skeleton className={`h-11 w-26 rounded-full ${onStage}`} />
				</span>
			</Stage>
			<StageSheet className="gap-4">
				<div className="-mx-5 flex gap-4 overflow-hidden px-5">
					{['a', 'b', 'c', 'd', 'e'].map((id) => (
						<span key={id} className="flex w-16 shrink-0 flex-col items-center gap-2">
							<Skeleton className="size-16 rounded-full" />
							<Skeleton className="h-3 w-10" />
						</span>
					))}
				</div>
				<div className="flex flex-col gap-3">
					{['w-2/5', 'w-1/2'].map((width) => (
						<span key={width} className="flex items-center gap-3">
							<Skeleton className="size-11 shrink-0 rounded-2xl" />
							<span className="flex flex-1 flex-col gap-2">
								<Skeleton className={`h-4 ${width}`} />
								<Skeleton className="h-3 w-1/4" />
							</span>
							<Skeleton className="h-4 w-16" />
						</span>
					))}
				</div>
				<Skeleton className="mt-2 h-5 w-32" />
				<div className="-mx-5 flex gap-2 overflow-hidden px-5">
					{['a', 'b', 'c'].map((id) => (
						<Skeleton key={id} className="h-29 w-34 shrink-0 rounded-2xl" />
					))}
				</div>
			</StageSheet>
		</output>
	);
}
