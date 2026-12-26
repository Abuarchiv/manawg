import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva, type VariantProps } from 'class-variance-authority';
import { isValidElement } from 'react';
import { cn } from '@/shared/lib/cn';

const buttonVariantsRaw = cva(
	"group/button relative inline-flex max-w-full items-center justify-center rounded-full border border-transparent bg-clip-padding text-center text-sm font-semibold whitespace-normal [overflow-wrap:break-word] transition-[color,background-color,border-color,transform] duration-[80ms] ease-out motion-safe:active:scale-[0.97] motion-reduce:active:scale-100 motion-reduce:transition-none outline-none select-none after:absolute after:left-1/2 after:top-1/2 after:h-[44px] after:w-full after:min-w-[44px] after:-translate-x-1/2 after:-translate-y-1/2 after:content-[''] data-[bottom-nav-item]:after:hidden in-data-[slot=button-group]:after:min-w-0 in-data-[slot=input-group]:after:min-w-0 [@media(any-hover:hover)]:focus-visible:border-ring [@media(any-hover:hover)]:focus-visible:ring-3 [@media(any-hover:hover)]:focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4.5",
	{
		variants: {
			variant: {
				default:
					'bg-primary text-primary-foreground hover:bg-primary/85 active:bg-primary/85 disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100',
				plate: 'plate',
				outline:
					'border-input/60 bg-background text-foreground hover:bg-muted active:bg-muted aria-expanded:bg-muted dark:bg-transparent',
				secondary:
					'bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] active:bg-accent aria-expanded:bg-secondary aria-expanded:text-secondary-foreground',
				ghost:
					'hover:bg-muted hover:text-foreground active:bg-muted aria-expanded:bg-muted aria-expanded:text-foreground',
				quiet: 'text-foreground underline underline-offset-4 hover:bg-muted active:bg-muted',
				destructive:
					'bg-destructive/10 text-destructive-text hover:bg-destructive/20 active:bg-destructive/30 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40',
				'destructive-solid':
					'bg-destructive text-white hover:bg-destructive/90 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:text-background dark:focus-visible:ring-destructive/40',
				link: 'text-primary underline underline-offset-4 active:text-primary/80',
			},
			size: {
				default:
					'min-h-10 h-auto gap-1.5 px-4 py-1.5 has-data-[icon=inline-end]:pr-3.5 has-data-[icon=inline-start]:pl-3.5',
				xs: "min-h-7 h-auto gap-1 px-2.5 py-0.5 text-xs [&_svg:not([class*='size-'])]:size-3.5",
				sm: "min-h-10 h-auto gap-1.5 px-3.5 py-1 text-meta has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3 [&_svg:not([class*='size-'])]:size-4",
				lg: 'min-h-13 h-auto gap-2 px-6 py-2 text-base',
				icon: "size-10 [&_svg:not([class*='size-'])]:size-5",
				'icon-xs': "size-7 [&_svg:not([class*='size-'])]:size-4",
				'icon-sm': 'size-9',
				'icon-lg': "size-13 [&_svg:not([class*='size-'])]:size-6",
			},
		},
		defaultVariants: {
			variant: 'default',
			size: 'default',
		},
	},
);

/**
 * Merged, so `<a className={buttonVariants({ variant: 'outline' })}>` does not keep the base
 * `border-transparent` next to the variant's `border-border` (the transparent one won in light mode).
 */
const buttonVariants = (props?: Parameters<typeof buttonVariantsRaw>[0]) =>
	cn(buttonVariantsRaw(props));

function Button({
	className,
	variant = 'default',
	size = 'default',
	...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
	// Base UI adds role="button" to every non-native button, which makes a link-rendered button
	// (render={<Link href />} nativeButton={false}) announce as a button. It stays a link.
	const linkRole =
		props.nativeButton === false &&
		isValidElement<{ href?: string }>(props.render) &&
		props.render.props.href !== undefined
			? 'link'
			: undefined;
	return (
		<ButtonPrimitive
			data-slot="button"
			className={cn(buttonVariants({ variant, size }), className)}
			{...(linkRole ? { role: linkRole } : {})}
			{...props}
		/>
	);
}

export { Button, buttonVariants };
