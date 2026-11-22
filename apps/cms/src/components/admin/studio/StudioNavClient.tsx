'use client'

import { Link, useNav, useWindowInfo } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

import { Wordmark } from '../../brand/Wordmark'
import { isCurrent, type NavGroupSpec } from './nav-model'

type Props = { groups: NavGroupSpec[]; academy: string; person: { name: string; role: string; initials: string } }

// Keeps Payload's nav shell (the `nav` classes and useNav) so the header's
// menu button still opens and closes it on small screens.
export function StudioNavClient({ groups, academy, person }: Props) {
  const pathname = usePathname() ?? ''
  const { navOpen, navRef, hydrated, shouldAnimate, setNavOpen } = useNav()
  // Payload closes the nav below 1440px; laptops are wide enough for it, so
  // keep it open above the tablet breakpoint (it still collapses by hand).
  const { breakpoints } = useWindowInfo()
  useEffect(() => {
    // after Payload's own provider effect, which runs after this child's
    if (!hydrated || breakpoints.m !== false) return
    const t = setTimeout(() => setNavOpen(true), 0)
    return () => clearTimeout(t)
  }, [hydrated, breakpoints.l, breakpoints.m, setNavOpen])
  const cls = ['nav', 'studio-nav', navOpen && 'nav--nav-open', shouldAnimate && 'nav--nav-animate', hydrated && 'nav--nav-hydrated'].filter(Boolean).join(' ')
  return (
    <aside className={cls} inert={!navOpen ? true : undefined} aria-label="Studio">
      <div className="nav__scroll studio-nav__scroll" ref={navRef}>
        <Link href="/admin" className="studio-nav__brand" prefetch={false}>
          <Wordmark size={15} suffix="Studio" />
        </Link>
        <div className="studio-nav__academy" title="Your academy">
          {academy}
        </div>
        {groups.map((g) => (
          <div key={g.title} className="studio-nav__group">
            <span className="studio-nav__title">{g.title}</span>
            {g.items.map((i) => {
              const current = isCurrent(i.href, pathname)
              return (
                <Link key={i.href} href={i.href} prefetch={false} className={current ? 'studio-nav__link on' : 'studio-nav__link'} aria-current={current ? 'page' : undefined}>
                  {i.label}
                </Link>
              )
            })}
          </div>
        ))}
        <div className="studio-nav__me">
          <span className="studio-nav__avatar" aria-hidden="true">
            {person.initials}
          </span>
          <span className="studio-nav__who">
            <span className="studio-nav__name">{person.name}</span>
            <span className="studio-nav__role">{person.role}</span>
          </span>
          <Link href="/admin/logout" prefetch={false} className="studio-nav__out">
            Sign out
          </Link>
        </div>
      </div>
    </aside>
  )
}
