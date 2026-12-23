import { Button } from '@/components/ui/button';

/** A line below the header for what is out of date; the conversation stays readable. */
export function ChatBanner({
	message,
	actionLabel,
	onAction,
}: {
	message: string;
	actionLabel: string;
	onAction: () => void;
}) {
	return (
		<div
			role="status"
			className="relative z-1 flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border bg-background py-1.5 ps-4 pe-3 text-sm"
		>
			<span className="min-w-0 flex-[1_1_9rem] text-muted-foreground">{message}</span>
			<Button
				variant="secondary"
				className="min-h-11 shrink-0 rounded-full px-4"
				onClick={onAction}
			>
				{actionLabel}
			</Button>
		</div>
	);
}
