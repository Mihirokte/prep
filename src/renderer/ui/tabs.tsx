import * as React from 'react'
import { cn } from '../lib/utils'
import { Tabs as TabsPrimitive } from 'radix-ui'

function Tabs({ className, orientation = 'horizontal', ...props }: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      orientation={orientation}
      className={cn('flex gap-6 data-[orientation=horizontal]:flex-col', className)}
      {...props}
    />
  )
}

function TabsList({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn('flex w-full flex-wrap items-end gap-x-6 gap-y-0 border-b border-hair', className)}
      {...props}
    />
  )
}

function TabsTrigger({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        // Underline tabs: secondary ink, the active tab in ink over a 2px accent rule.
        'relative -mb-px inline-flex h-10 items-center gap-2 border-b-2 border-transparent text-[14px] leading-5 font-medium whitespace-nowrap text-ink-2 transition-[color,border-color] duration-[var(--dur-1)] hover:text-ink focus-visible:rounded-[var(--r-xs)] data-[state=active]:border-brand data-[state=active]:text-ink disabled:pointer-events-none disabled:text-ink-2',
        className,
      )}
      {...props}
    />
  )
}

function TabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content data-slot="tabs-content" className={cn('flex-1 outline-none', className)} {...props} />
}

export { Tabs, TabsList, TabsTrigger, TabsContent }
