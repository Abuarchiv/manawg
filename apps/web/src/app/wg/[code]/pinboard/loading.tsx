import { SubNav } from '@/components/wg/SubNav';
import { AnnouncementSkeleton } from '@/features/announcements/components/AnnouncementSkeleton';

export default function Loading() {
	return (
		<div className="mx-auto flex w-full max-w-[var(--app-frame-width)] flex-col gap-5 px-5 pt-1 pb-3">
			<SubNav />
			<AnnouncementSkeleton />
		</div>
	);
}
