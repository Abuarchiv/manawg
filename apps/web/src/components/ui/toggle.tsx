'use client';

import { cva } from 'class-variance-authority';

const toggleVariants = cva(
	"group/toggle relative inline-flex min-w-0 after:absolute after:inset-x-0 after:top-1/2 after:h-11 after:-translate-y-1/2 after:content-[''] max-w-full items-center justify-center gap-1.5 rounded-full text-sm font-semibold whitespace-normal [overflow-wrap:anywhere] transition-[color,background-color,border-color,transform] duration-[120ms] ease-out outline-none hover:bg-muted hover:text-foreground active:bg-muted active:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 aria-pressed:bg-muted dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
	{
		variants: {
			variant: {
				default: 'bg-transparent',
				outline:
					'border border-input/60 bg-background hover:bg-muted aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background aria-pressed:hover:bg-foreground/90 aria-pressed:hover:text-background aria-pressed:active:bg-foreground/90 aria-pressed:active:text-background',
				segmented:
					'min-w-fit flex-1 [overflow-wrap:normal] motion-safe:active:scale-[0.97] bg-transparent text-foreground/75 hover:bg-transparent aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-(--segment-shadow) dark:aria-pressed:bg-foreground/15 focus-visible:aria-pressed:ring-[3px] focus-visible:aria-pressed:ring-ring dark:focus-visible:aria-pressed:ring-ring',
			},
			size: {
				default:
					'min-h-10 min-w-10 h-auto px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3',
				sm: "min-h-9 min-w-9 h-auto px-3.5 text-meta has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
				lg: 'min-h-12 min-w-12 h-auto px-5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
			},
		},
		// After the size variants so min-w-fit wins over their min-w-8; a segment never shrinks
		// below its label, the group wraps instead (200 % text).
		compoundVariants: [{ variant: 'segmented', class: 'min-w-fit' }],
		defaultVariants: {
			variant: 'default',
			size: 'default',
		},
	},
);

export { toggleVariants };
