'use client'

import type { ReactNode } from 'react'

// Menu parts (WS-10), used inside a Popover with kind="menu".

export function MenuHead({ avatar, title, subtitle }: { avatar: ReactNode; title: string; subtitle?: string }) {
  return (
    <div className="ui-menu-head">
      {avatar}
      <div>
        <strong>{title}</strong>
        {subtitle ? <span>{subtitle}</span> : null}
      </div>
    </div>
  )
}

export const MenuLabel = ({ children }: { children: ReactNode }) => <div className="ui-menu-label">{children}</div>
export const MenuSeparator = () => <hr className="ui-menu-sep" />

type ItemBase = { icon?: ReactNode; children: ReactNode; danger?: boolean }

export function MenuLink({ href, icon, children, danger }: ItemBase & { href: string }) {
  return (
    <a role="menuitem" href={href} className={danger ? 'ui-menu-item danger' : 'ui-menu-item'}>
      <span className="ui-menu-icon" aria-hidden="true">
        {icon}
      </span>
      {children}
    </a>
  )
}

export function MenuButton({ onSelect, icon, children, danger, type = 'button' }: ItemBase & { onSelect?: () => void; type?: 'button' | 'submit' }) {
  return (
    <button role="menuitem" type={type} onClick={onSelect} className={danger ? 'ui-menu-item danger' : 'ui-menu-item'}>
      <span className="ui-menu-icon" aria-hidden="true">
        {icon}
      </span>
      {children}
    </button>
  )
}

export function MenuRadio({ checked, onSelect, icon, children }: ItemBase & { checked: boolean; onSelect: () => void }) {
  return (
    <button role="menuitemradio" type="button" aria-checked={checked} onClick={onSelect} className="ui-menu-item">
      <span className="ui-menu-icon" aria-hidden="true">
        {icon}
      </span>
      {children}
      {checked ? (
        <span className="ui-menu-check" aria-hidden="true">
          ✓
        </span>
      ) : null}
    </button>
  )
}
