import * as React from 'react'
import { cn } from '../lib/utils'

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        // A raised field with a hairline; the edge darkens on hover and takes the accent on focus.
        'h-[var(--field-h)] w-full min-w-0 rounded-[var(--r-sm)] border border-hair-strong bg-surface px-3 py-1.5 font-sans text-[14px] leading-5 text-ink transition-[border-color] duration-[var(--dur-1)] placeholder:text-ink-2 hover:border-edge focus-visible:border-brand focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--accent-tint)] disabled:pointer-events-none disabled:bg-wash',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
