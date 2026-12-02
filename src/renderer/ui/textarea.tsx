import * as React from 'react'
import { cn } from '../lib/utils'

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        // The same field as Input, multi-line.
        'block min-h-24 w-full resize-y rounded-[var(--r-sm)] border border-hair-strong bg-surface px-3 py-2 font-sans text-[14px] leading-6 text-ink transition-[border-color] duration-[var(--dur-1)] placeholder:text-ink-2 hover:border-edge focus-visible:border-brand focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--accent-tint)] disabled:bg-wash',
        className,
      )}
      {...props}
    />
  )
}

export { Textarea }
