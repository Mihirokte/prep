import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../lib/utils'
import { Slot } from 'radix-ui'

// Buttons. One filled primary (the accent) per view; secondary is a raised
// surface with a hairline; ghost for toolbars. Disabled buttons keep
// full-opacity text (no faded text) and lose the fill. 14px medium labels.
const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[var(--r-sm)] border text-[14px] leading-5 font-medium no-underline transition-[color,background-color,border-color,transform] duration-[var(--dur-1)] ease-[var(--ease)] hover:no-underline active:translate-y-px disabled:pointer-events-none disabled:border-hair disabled:bg-wash disabled:text-ink-2 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground hover:bg-[var(--accent-fill-hover)]',
        outline: 'border-hair-strong bg-transparent text-ink hover:border-edge hover:bg-wash',
        secondary: 'border-hair-strong bg-surface text-ink hover:border-edge hover:bg-wash',
        destructive: 'border-hair-strong bg-transparent text-danger hover:border-danger hover:bg-wash',
        ghost: 'border-transparent bg-transparent text-ink hover:bg-wash',
        link: 'border-transparent bg-transparent px-0 text-brand underline decoration-[color-mix(in_srgb,currentColor_40%,transparent)] underline-offset-[3px] hover:decoration-current active:translate-y-0',
      },
      size: {
        default: 'h-[var(--btn-h)] px-3.5',
        xs: 'h-[var(--btn-h-xs)] px-2.5',
        sm: 'h-[var(--btn-h-sm)] px-3',
        lg: 'h-11 px-5 text-[16px] leading-6',
        icon: 'size-9',
        'icon-xs': 'size-6',
        'icon-sm': 'size-8',
        'icon-lg': 'size-11',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  ...props
}: React.ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'button'
  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
