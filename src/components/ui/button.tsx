import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg text-[12.5px] font-medium transition-all duration-120 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent disabled:pointer-events-none disabled:opacity-45 select-none',
  {
    variants: {
      variant: {
        default: 'bg-accent text-white hover:bg-accent-hover shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]',
        secondary: 'border border-border-strong bg-elevated text-foreground hover:bg-hover shadow-[var(--shadow-card)]',
        ghost: 'text-foreground-secondary hover:bg-hover hover:text-foreground',
        outline: 'border border-border bg-transparent text-foreground hover:bg-hover hover:border-border-strong',
        danger: 'border border-semantic-red/30 bg-semantic-red/10 text-semantic-red hover:bg-semantic-red/18',
      },
      size: {
        default: 'h-8 px-3.5',
        sm: 'h-8 px-3 text-[12px]',
        xs: 'h-6.5 px-2.5 text-[11px] rounded-[6px]',
        icon: 'h-8 w-8 p-0',
        'icon-sm': 'h-6 w-6 p-0 rounded-[6px]',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
  )
);
Button.displayName = 'Button';
