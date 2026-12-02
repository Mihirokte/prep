import * as React from 'react'
import { Command as CommandPrimitive } from 'cmdk'
import { cn } from '../lib/utils'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './dialog'
import { IconSearch } from './icons'

function Command({ className, ...props }: React.ComponentProps<typeof CommandPrimitive>) {
  return <CommandPrimitive data-slot="command" className={cn('flex h-full w-full flex-col overflow-hidden text-ink', className)} {...props} />
}

/** The palette: a frosted sheet near the top of the window. */
function CommandDialog({
  title = 'Search',
  description = 'Jump to anything',
  children,
  className,
  footer,
  showCloseButton = true,
  ...props
}: React.ComponentProps<typeof Dialog> & { title?: string; description?: string; className?: string; footer?: React.ReactNode; showCloseButton?: boolean }) {
  return (
    <Dialog {...props}>
      <DialogHeader className="sr-only">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <DialogContent top glass className={cn('p-0', className)} showCloseButton={showCloseButton}>
        <Command
          className={cn(
            '[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-[12px] [&_[cmdk-group-heading]]:leading-4 [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-ink-2',
          )}
        >
          {children}
        </Command>
        {footer}
      </DialogContent>
    </Dialog>
  )
}

function CommandInput({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Input>) {
  return (
    <div data-slot="command-input-wrapper" className="flex h-14 items-center gap-3 border-b border-hair px-5">
      <IconSearch className="size-[18px] shrink-0 text-ink-2" />
      <CommandPrimitive.Input
        data-slot="command-input"
        className={cn('h-full w-full bg-transparent font-sans text-[16px] leading-6 outline-none placeholder:text-ink-2 disabled:text-ink-2', className)}
        {...props}
      />
    </div>
  )
}

function CommandList({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.List>) {
  return <CommandPrimitive.List data-slot="command-list" className={cn('max-h-[52vh] scroll-py-2 overflow-y-auto overflow-x-hidden', className)} {...props} />
}
function CommandEmpty({ ...props }: React.ComponentProps<typeof CommandPrimitive.Empty>) {
  return <CommandPrimitive.Empty data-slot="command-empty" className="px-5 py-10 text-center text-ink-2" {...props} />
}
function CommandGroup({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Group>) {
  return <CommandPrimitive.Group data-slot="command-group" className={cn('overflow-hidden', className)} {...props} />
}
function CommandSeparator({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Separator>) {
  return <CommandPrimitive.Separator data-slot="command-separator" className={cn('my-1 h-px bg-hair', className)} {...props} />
}
function CommandItem({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Item>) {
  return (
    <CommandPrimitive.Item
      data-slot="command-item"
      className={cn(
        'relative flex min-h-10 cursor-default items-center gap-3 rounded-[var(--r-sm)] px-3 py-2 text-[14px] leading-5 outline-none select-none data-[selected=true]:bg-[var(--bg-active)] data-[selected=true]:text-ink data-[disabled=true]:pointer-events-none data-[disabled=true]:text-ink-2',
        className,
      )}
      {...props}
    />
  )
}
function CommandShortcut({ className, ...props }: React.ComponentProps<'span'>) {
  return <span data-slot="command-shortcut" className={cn('ml-auto text-[12px] text-ink-2', className)} {...props} />
}

export { Command, CommandDialog, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem, CommandShortcut, CommandSeparator }
