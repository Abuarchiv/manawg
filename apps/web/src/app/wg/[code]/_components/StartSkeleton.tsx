import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';
import { StageSheet } from '@/components/wg/Stage';

/** The start page before its first answer, with everything where it will stay. */
export function StartSkeleton() {
	const t = useTranslations('home.stage');
	return (
		<output aria-label={t('loading')} aria-live="polite" aria-busy="true" className="block">
			<StageSheet className="gap-5">
				<div className="-mx-5 flex gap-4 overflow-hidden px-5">
					{['a', 'b', 'c', 'd', 'e'].map((id) => (
						<span key={id} className="flex w-18 shrink-0 flex-col items-center gap-2">
							<Skeleton className="size-18 rounded-full" />
							<Skeleton className="h-3 w-10" />
						</span>
					))}
				</div>
				<Skeleton className="h-52 rounded-[2rem]" />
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
				<div className="-mx-5 flex gap-0.5 overflow-hidden px-5">
					{['a', 'b', 'c'].map((id) => (
						<Skeleton
							key={id}
							className="h-52 w-38 shrink-0 rounded-none first:rounded-l-[1.75rem]"
						/>
					))}
				</div>
			</StageSheet>
		</output>
	);
}
