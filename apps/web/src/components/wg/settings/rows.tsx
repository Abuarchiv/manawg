import { useTranslations } from 'next-intl';
import { type ReactNode, useId } from 'react';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { type Icon, MoreIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { ThingPhoto } from '@/components/ui/thing';
import { PageLink } from '@/components/wg/PageLink';
import { SectionHead } from '@/components/wg/SectionHead';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';

/** Hidden heading of the open settings page; it takes the focus when its button goes away. */
export const SETTINGS_TITLE_ID = 'settings-title';

/** One group of settings: a heading with an optional action, a line of context and plain rows. */
export function Group({
	id,
	title,
	hint,
	action,
	children,
}: {
	id?: string;
	title: string;
	hint?: ReactNode;
	action?: ReactNode;
	children: ReactNode;
}) {
	const headId = useId();
	return (
		<section id={id} aria-labelledby={headId} className="flex min-w-0 scroll-mt-24 flex-col gap-3">
			<div className="grid min-w-0 grid-cols-1 gap-1">
				<div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2">
					<SectionHead id={headId}>{title}</SectionHead>
					{action}
				</div>
				{hint && <p className="text-meta text-balance text-muted-foreground">{hint}</p>}
			</div>
			{children}
		</section>
	);
}

const ROW = 'flex min-h-14 min-w-0 flex-wrap items-center gap-x-3 gap-y-1 py-1.5 text-left';

/** Ground and touch reaction of a row that is one big button; it reaches a little over the text edge. */
const PRESSABLE =
	'relative -mx-3 w-[calc(100%+1.5rem)] rounded-2xl px-3 outline-none transition-[background-color,transform] duration-150 active:bg-secondary focus-visible:ring-3 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-60 motion-safe:active:scale-[0.98]';

interface RowProps {
	lead?: ReactNode;
	label: ReactNode;
	detail?: ReactNode;
	/** Value, pill or control on the right. */
	children?: ReactNode;
	className?: string;
}

/** Inside of a row: picture, words, and on the right the value or what a tap does. */
function RowBody({ lead, label, detail, children, id }: RowProps & { id?: string }) {
	return (
		<>
			{lead}
			<span className="min-w-0 flex-1 basis-[6.3rem] text-balance">
				<span
					{...(id && { id })}
					className="block text-body font-semibold hyphens-auto [overflow-wrap:anywhere] [-webkit-hyphenate-limit-before:6] [hyphenate-limit-chars:14_6_4]"
				>
					{label}
				</span>
				{detail && (
					<span
						{...(id && { id: `${id}-detail` })}
						className="block text-meta text-muted-foreground [overflow-wrap:anywhere]"
					>
						{detail}
					</span>
				)}
			</span>
			{children}
		</>
	);
}

export function Row({ className, ...body }: RowProps) {
	return (
		<div className={cn(ROW, className)}>
			<RowBody {...body} />
		</div>
	);
}

/** The label is the name of the button, the line below it only describes it. */
function namedByLabel(id: string, detail: ReactNode, name: string | undefined) {
	return {
		...(!name && { 'aria-labelledby': id }),
		...(detail ? { 'aria-describedby': `${id}-detail` } : {}),
	};
}

export function RowButton({
	lead,
	label,
	detail,
	children,
	className,
	...props
}: RowProps & Omit<React.ComponentProps<'button'>, 'children'>) {
	const id = useId();
	return (
		<button
			type="button"
			className={cn(ROW, PRESSABLE, className)}
			{...namedByLabel(id, detail, props['aria-label'])}
			{...props}
		>
			<RowBody id={id} lead={lead} label={label} detail={detail}>
				{children}
			</RowBody>
		</button>
	);
}

export function RowLink({
	href,
	external = false,
	className,
	...body
}: RowProps & { href: string; external?: boolean }) {
	const t = useTranslations('common');
	const id = useId();
	const name = external ? t('opensInNewTab', { label: String(body.label) }) : undefined;
	return (
		<PageLink
			href={href}
			{...(external && { target: '_blank', rel: 'noopener noreferrer', 'aria-label': name })}
			{...namedByLabel(id, body.detail, name)}
			className={cn(ROW, PRESSABLE, className)}
		>
			<RowBody id={id} {...body}>
				{body.children}
			</RowBody>
		</PageLink>
	);
}

/** Looks like a small button but belongs to the row around it, which takes the tap. */
export function RowPill({ children }: { children: ReactNode }) {
	return (
		<span className="ml-auto inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-secondary px-3.5 text-meta font-semibold">
			{children}
		</span>
	);
}

/** ⋯ of an entry, at the end of its row or at the top right of its sheet. Taking it away always stands here. */
export function RemoveMenu({
	label,
	action,
	icon: Icon,
	onSelect,
	busy = false,
	disabled = false,
}: {
	/** Name of the ⋯ with the entry in it. */
	label: string;
	action: string;
	icon: Icon;
	onSelect: () => void;
	busy?: boolean;
	disabled?: boolean;
}) {
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={
					// The working one keeps the focus, so a refusal does not send it to the top of the page.
					<Button
						variant="secondary"
						size="icon"
						className="ml-auto"
						focusableWhenDisabled={busy}
						aria-busy={busy}
					/>
				}
				disabled={busy || disabled}
				aria-label={label}
			>
				{busy ? <Spinner aria-hidden /> : <MoreIcon aria-hidden />}
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-auto max-w-[min(20rem,calc(100vw-1rem))]">
				<DropdownMenuItem
					variant="destructive"
					// Tighter with large text, where one long word needs the line.
					className="gap-[min(0.75rem,2.5vw)] px-[min(0.75rem,3vw)]"
					onClick={onSelect}
				>
					<Icon aria-hidden />
					<span className="min-w-0 hyphens-auto [overflow-wrap:anywhere]">{action}</span>
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

/** Picture ground for rows without a person or a thing; a circle would stand for a person. */
export function RowIcon({ children }: { children: ReactNode }) {
	return (
		<span
			aria-hidden
			className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-secondary [&_svg]:size-5.5"
		>
			{children}
		</span>
	);
}

/** Photo of the thing a row or tile is about; without one it is a note from the pinboard. */
export function TopicPhoto({
	thing,
	box,
	className,
}: {
	thing: Thing | null;
	box: number;
	className?: string;
}) {
	if (thing) return <ThingPhoto thing={thing} box={box} {...(className && { className })} />;
	return (
		<span
			aria-hidden
			className={cn(
				'flex shrink-0 -rotate-6 flex-col justify-center gap-[12%] rounded-[14%] bg-yellow px-[2%] text-on-yellow/45',
				className,
			)}
			style={{ width: box * 0.68, height: box * 0.68 }}
		>
			<span className="mx-[16%] h-[7%] rounded-full bg-current" />
			<span className="mx-[16%] h-[7%] rounded-full bg-current" />
			<span className="mr-[42%] ml-[16%] h-[7%] rounded-full bg-current" />
		</span>
	);
}
