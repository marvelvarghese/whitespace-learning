import { cookies } from 'next/headers'
import type { ReactNode } from 'react'

import { FONTS_HREF, Wordmark } from '../../components/brand/Wordmark'
import { SearchBox } from '../../components/learn/SearchBox'
import { ThemeSwitch, type Theme } from '../../components/learn/ThemeSwitch'
import { learnerSession } from '../../lms/session'
import { signOut } from './actions'
import './learn.css'

// Every page depends on who is signed in: nothing here is prerendered.
export const dynamic = 'force-dynamic'

export const metadata = { title: { default: 'WhiteSpaceLearning', template: '%s — WhiteSpaceLearning' } }

// One header everywhere (whitespacelearning-lms WS6): the wordmark, the
// learner's nav (Desk · Courses · Notes), search, and the account.
export default async function LearnLayout({ children }: { children: ReactNode }) {
  const { learner } = await learnerSession()
  const saved = (await cookies()).get('ws-theme')?.value
  const theme: Theme = saved === 'light' || saved === 'dark' ? saved : 'system'
  const initial = (learner?.name ?? learner?.email ?? '?').trim()[0]?.toUpperCase() ?? '?'
  return (
    <html lang="en" data-theme={theme === 'system' ? undefined : theme}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={FONTS_HREF} />
      </head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <header className="ws-header">
          <div className="ws-header-inner">
            <a className="ws-brand" href={learner ? '/me' : '/'} aria-label="WhiteSpaceLearning home">
              <Wordmark />
            </a>
            <nav className="ws-nav" aria-label="Main">
              {learner ? (
                <>
                  <a href="/me">Desk</a>
                  <a href="/courses">Courses</a>
                  <a href="/notes">Notes</a>
                </>
              ) : (
                <>
                  <a href="/courses">Courses</a>
                  <a href="/#how">How it works</a>
                </>
              )}
            </nav>
            <div className="ws-tools">
              <SearchBox />
              <ThemeSwitch initial={theme} />
              {learner ? (
                <details className="ws-account">
                  <summary aria-label={`Account, ${learner.name ?? learner.email}`}>{initial}</summary>
                  <div className="ws-account-menu">
                    <span className="muted small">{learner.name ?? learner.email}</span>
                    <a href="/me">Your desk</a>
                    <a href="/notes">Your notes</a>
                    <form action={signOut}>
                      <button className="linkish" type="submit">Sign out</button>
                    </form>
                  </div>
                </details>
              ) : (
                <span className="ws-auth">
                  <a href="/login">Sign in</a>
                  <a className="btn" href="/register">Create account</a>
                </span>
              )}
            </div>
          </div>
        </header>
        <main id="main" className="wrap">{children}</main>
        <footer className="foot">
          <div className="wrap">© WhiteSpaceLearning · Teachers and admins: <a href="/admin">open the studio</a>.</div>
        </footer>
      </body>
    </html>
  )
}
