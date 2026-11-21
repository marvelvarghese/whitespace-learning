'use client'

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'

// Popover (WS-10): a panel anchored to a trigger. Click or Enter opens it;
// Esc, a click outside, or choosing an item closes it, and focus goes back to
// the trigger. `trigger` receives the props its button needs.

export type TriggerProps = { 'aria-expanded': boolean; 'aria-haspopup': 'menu' | 'dialog'; 'aria-controls': string; onClick: () => void; ref: (el: HTMLButtonElement | null) => void }

export function Popover({
  trigger,
  children,
  align = 'end',
  kind = 'menu',
  label,
}: {
  trigger: (p: TriggerProps) => ReactNode
  children: (close: () => void) => ReactNode
  align?: 'start' | 'end'
  kind?: 'menu' | 'dialog'
  label: string
}) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement | null>(null)
  const panel = useRef<HTMLDivElement>(null)

  const close = useCallback((focusBack = true) => {
    setOpen(false)
    if (focusBack) button.current?.focus()
  }, [])

  useEffect(() => {
    if (!open) return
    const first = panel.current?.querySelector<HTMLElement>('[role="menuitem"], [role="menuitemradio"], a, button, input')
    first?.focus()
    const onDown = (e: MouseEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) close(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        close()
      }
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && panel.current) {
        const items = [...panel.current.querySelectorAll<HTMLElement>('[role="menuitem"], [role="menuitemradio"]')]
        if (!items.length) return
        e.preventDefault()
        const i = items.indexOf(document.activeElement as HTMLElement)
        const next = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length
        items[next]?.focus()
      }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, close])

  return (
    <div className="ui-pop-anchor" ref={root}>
      {trigger({
        'aria-expanded': open,
        'aria-haspopup': kind,
        'aria-controls': id,
        onClick: () => setOpen((o) => !o),
        ref: (el) => {
          button.current = el
        },
      })}
      {open ? (
        <div ref={panel} id={id} className={`ui-pop ${align}`} role={kind === 'menu' ? 'menu' : 'dialog'} aria-label={label}>
          {children(() => close())}
        </div>
      ) : null}
    </div>
  )
}
