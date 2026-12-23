import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { cn } from '@/shared/lib/cn';

/**
 * Who sits on the sofa of an invitation: the person who invited on the left, the visitor on the
 * right. The place stays empty until the visitor is known.
 */
export function SofaSeats({ host, guest }: { host: string | null; guest: string }) {
	const seat =
		'absolute bottom-[50%] aspect-square w-[23%] rounded-full motion-safe:animate-in motion-safe:slide-in-from-bottom-8 motion-safe:zoom-in-50 motion-safe:duration-500 motion-safe:delay-200 motion-safe:fill-mode-both';
	return (
		<div className="@container absolute inset-0">
			{host && <Seat name={host} className={cn(seat, 'left-[20%] -rotate-6')} />}
			{guest ? (
				<Seat key={guest} name={guest} className={cn(seat, 'right-[20%] rotate-6')} />
			) : (
				<span
					className={cn(seat, 'right-[20%] border-[3px] border-dashed border-white/90 bg-white/25')}
				/>
			)}
		</div>
	);
}

function Seat({ name, className }: { name: string; className: string }) {
	return (
		<span className={cn(className, 'shadow-float')}>
			<MemberAvatar name={name} className="size-full! text-[length:11cqw]! font-extrabold!" />
		</span>
	);
}
