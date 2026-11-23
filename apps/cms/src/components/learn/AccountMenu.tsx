'use client'

import { MenuButton, MenuHead, MenuLabel, MenuLink, MenuRadio, MenuSeparator } from '../ui/Menu'
import { Popover } from '../ui/Popover'
import { THEME_ICON, useTheme, type Theme } from './ThemeSwitch'

// The profile menu (WS-10): who you are, where to go, the theme, sign out.

const I = {
  desk: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8" strokeLinecap="round" /></svg>,
  courses: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 5h11a3 3 0 0 1 3 3v11H7a3 3 0 0 1-3-3Z" /><path d="M8 9h6" strokeLinecap="round" /></svg>,
  notes: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M5 4h14v11l-5 5H5Z" /><path d="M14 20v-5h5" /></svg>,
  out: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 16l-4-4 4-4M6 12h10" /></svg>,
}

// Sign out through Payload's REST logout, which clears the session cookie on
// every runtime (a server action's cookie change is lost on Workers: WS-14).
async function signOut() {
  await fetch('/api/learners/logout', { method: 'POST', credentials: 'include' }).catch((): undefined => undefined)
  window.location.assign('/')
}

export function AccountMenu({ name, email, initial, theme: initialTheme }: { name?: string; email?: string; initial: string; theme: Theme }) {
  const [theme, setTheme] = useTheme(initialTheme)
  const avatar = <span className="ui-avatar" aria-hidden="true">{initial}</span>
  return (
    <Popover
      label="Your account"
      trigger={(p) => (
        <button type="button" className="ui-avatar" aria-label={`Account, ${name ?? email ?? ''}`} {...p}>
          {initial}
        </button>
      )}
    >
      {() => (
        <div className="ui-menu">
          <MenuHead avatar={avatar} title={name ?? 'Learner'} subtitle={email} />
          <MenuSeparator />
          <MenuLink href="/me" icon={I.desk}>
            Your desk
          </MenuLink>
          <MenuLink href="/courses" icon={I.courses}>
            Courses
          </MenuLink>
          <MenuLink href="/notes" icon={I.notes}>
            Your notes
          </MenuLink>
          <MenuSeparator />
          <MenuLabel>Theme</MenuLabel>
          {(['system', 'light', 'dark'] as Theme[]).map((t) => (
            <MenuRadio key={t} checked={theme === t} onSelect={() => setTheme(t)} icon={<THEME_ICON theme={t} />}>
              {t === 'system' ? 'System' : t === 'light' ? 'Light' : 'Dark'}
            </MenuRadio>
          ))}
          <MenuSeparator />
          <MenuButton icon={I.out} danger onSelect={() => void signOut()}>
            Sign out
          </MenuButton>
        </div>
      )}
    </Popover>
  )
}
