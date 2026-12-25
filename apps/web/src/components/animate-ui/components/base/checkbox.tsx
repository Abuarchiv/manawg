import { cva, type VariantProps } from 'class-variance-authority';
import type * as React from 'react';
import {
	CheckboxIndicator as CheckboxIndicatorPrimitive,
	Checkbox as CheckboxPrimitive,
	type CheckboxProps as CheckboxPrimitiveProps,
} from '@/components/animate-ui/primitives/base/checkbox';
import { cn } from '@/shared/lib/cn';

const checkboxVariants = cva(
	'peer shrink-0 flex items-center justify-center outline-none focus-visible:ring-[3px] focus-visible:ring-ring aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 disabled:cursor-not-allowed disabled:opacity-50 transition-colors duration-150 motion-safe:active:scale-95 focus-visible:ring-offset-2 [&[data-checked],&[data-indeterminate]]:bg-primary [&[data-checked],&[data-indeterminate]]:text-primary-foreground',
	{
		variants: {
			variant: {
				default:
					'bg-background border-[1.5px] border-input [&[data-checked],&[data-indeterminate]]:border-primary',
				accent: 'bg-input',
			},
			size: {
				default: 'size-6 rounded-full',
				sm: 'size-5 rounded-full',
				lg: 'size-7.5 rounded-full',
			},
		},
		defaultVariants: {
			variant: 'default',
			size: 'default',
		},
	},
);

const checkboxIndicatorVariants = cva('', {
	variants: {
		size: {
			default: 'size-4',
			sm: 'size-3',
			lg: 'size-4.5',
		},
	},
	defaultVariants: {
		size: 'default',
	},
});

type CheckboxProps = CheckboxPrimitiveProps &
	VariantProps<typeof checkboxVariants> & {
		children?: React.ReactNode;
	};

function Checkbox({ className, children, variant, size, ...props }: CheckboxProps) {
	return (
		<CheckboxPrimitive className={cn(checkboxVariants({ variant, size, className }))} {...props}>
			{children}
			<CheckboxIndicatorPrimitive className={cn(checkboxIndicatorVariants({ size }))} />
		</CheckboxPrimitive>
	);
}

export { Checkbox };
