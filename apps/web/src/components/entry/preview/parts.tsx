import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { CheckIcon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SwipeRow } from '@/components/wg/SwipeRow';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';

/** The thing of a row with the person it belongs to at its corner, as on the pages of a flat. */
export function RowPicture({ thing, person }: { thing: Thing; person?: string }) {
	return (
		<span
			aria-hidden
			className="relative flex size-16 shrink-0 items-center justify-center @max-[13rem]:hidden"
		>
			<ThingPhoto thing={thing} box={70} />
			{person && (
				<MemberAvatar
					name={person}
					size={26}
					className="absolute -right-1 -bottom-0.5 ring-3 ring-background"
				/>
			)}
		</span>
	);
}

/** What a row says: the name, and below it who or when. */
export function RowText({ title, children }: { title: ReactNode; children: ReactNode }) {
	return (
		<span
			data-slot="item-content"
			className="flex min-w-0 flex-1 basis-28 flex-col hyphens-auto [overflow-wrap:break-word]"
		>
			<span className="text-body font-semibold">{title}</span>
			<span className="text-meta text-muted-foreground">{children}</span>
		</span>
	);
}

/** A task or an article: ticked at its circle, by tapping the row or by swiping it. */
export function TickRow({
	thing,
	person,
	title,
	detail,
	checked,
	onToggle,
}: {
	thing: Thing;
	person?: string;
	title: string;
	detail: string;
	checked: boolean;
	onToggle: () => void;
}) {
	const t = useTranslations('entry.preview');
	return (
		<li className="@container motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-3 motion-safe:duration-300">
			<SwipeRow right={{ icon: CheckIcon, label: t('tick'), onCommit: onToggle }}>
				<label className="flex min-w-0 cursor-pointer items-center gap-3.5 px-5 py-2">
					<RowPicture thing={thing} {...(person && { person })} />
					<RowText
						title={
							<span className={cn(checked && 'text-muted-foreground line-through')}>{title}</span>
						}
					>
						{detail}
					</RowText>
					<span className="relative flex size-7 shrink-0">
						<input
							type="checkbox"
							checked={checked}
							onChange={onToggle}
							aria-label={title}
							className="peer size-7 cursor-pointer appearance-none rounded-full border-[1.5px] border-input outline-none transition-[background-color,border-color,scale] duration-100 checked:border-yellow checked:bg-yellow focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-safe:active:scale-90"
						/>
						<CheckIcon
							aria-hidden
							strokeWidth={3.2}
							className="pointer-events-none absolute inset-0 m-auto size-4 scale-0 text-on-yellow transition-transform duration-200 ease-[cubic-bezier(0.3,1.7,0.5,1)] peer-checked:scale-100"
						/>
					</span>
				</label>
			</SwipeRow>
		</li>
	);
}
