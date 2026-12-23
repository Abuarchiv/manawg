import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { CheckIcon } from '@/components/ui/icons';
import { ThingTile } from '@/components/ui/thing';
import { SwipeRow } from '@/components/wg/SwipeRow';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';

/** The thing of a row, as on the pages of a flat. */
export function RowPicture({ thing }: { thing: Thing }) {
	return <ThingTile thing={thing} size={48} className="@max-[13rem]:hidden" />;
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
	title,
	detail,
	checked,
	onToggle,
}: {
	thing: Thing;
	title: string;
	detail: string;
	checked: boolean;
	onToggle: () => void;
}) {
	const t = useTranslations('entry.preview');
	return (
		<li className="@container motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-3 motion-safe:duration-300">
			<SwipeRow right={{ icon: CheckIcon, label: t('tick'), onCommit: onToggle }}>
				<label
					htmlFor={`preview-${thing}`}
					className="flex min-w-0 cursor-pointer items-center gap-3.5 px-5 py-2"
				>
					<RowPicture thing={thing} />
					<RowText
						title={
							<span className={cn(checked && 'text-muted-foreground line-through')}>{title}</span>
						}
					>
						{detail}
					</RowText>
					<TickBox id={`preview-${thing}`} title={title} checked={checked} onToggle={onToggle} />
				</label>
			</SwipeRow>
		</li>
	);
}

/** The round check itself. */
export function TickBox({
	id,
	title,
	checked,
	onToggle,
	className,
}: {
	id: string;
	title: string;
	checked: boolean;
	onToggle: () => void;
	className?: string;
}) {
	return (
		<span className={cn('relative flex size-7 shrink-0', className)}>
			<input
				type="checkbox"
				id={id}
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
	);
}
