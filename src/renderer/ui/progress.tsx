import * as React from 'react'
import { cn } from '../lib/utils'
import { Progress as ProgressPrimitive } from 'radix-ui'

// A thin rounded bar: a hairline-tinted track with an ink fill.
function Progress({ className, value, ...props }: React.ComponentProps<typeof ProgressPrimitive.Root>) {
  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      value={value}
      className={cn('relative h-1.5 w-full overflow-hidden rounded-full bg-[var(--line)]', className)}
      {...props}
    >
      <ProgressPrimitive.Indicator
        data-slot="progress-indicator"
        className="h-full rounded-full bg-ink transition-[width] duration-500 ease-[var(--ease)]"
        style={{ width: `${value || 0}%` }}
      />
    </ProgressPrimitive.Root>
  )
}

export { Progress }
