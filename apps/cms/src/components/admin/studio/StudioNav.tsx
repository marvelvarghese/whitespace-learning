import type { ServerProps } from 'payload'

import { navFor } from './nav-model'
import { StudioNavClient } from './StudioNavClient'

// The studio nav (WS-12): replaces Payload's list of every collection with
// the design's four groups, the academy, and who is signed in.

const ROLE_LABEL: Record<string, string> = { admin: 'Admin', editor: 'Editor', instructor: 'Teacher', ta: 'Teaching assistant' }

type Props = ServerProps & { visibleEntities?: { collections: string[] } }

export async function StudioNav(props: Props) {
  const { payload, user, visibleEntities } = props
  const u = user as { name?: string | null; email?: string; role?: string | null } | null | undefined
  const tenants = await payload.find({ collection: 'tenants', limit: 1, depth: 0, user: user as never, overrideAccess: false }).catch((): undefined => undefined)
  const academy = (tenants?.docs[0] as { name?: string } | undefined)?.name ?? 'Your academy'
  const name = u?.name || u?.email || 'You'
  return (
    <StudioNavClient
      groups={navFor(visibleEntities?.collections ?? [])}
      academy={academy}
      person={{ name, role: ROLE_LABEL[u?.role ?? ''] ?? 'Staff', initials: initials(name) }}
    />
  )
}

function initials(name: string): string {
  const parts = name.replace(/@.*/, '').split(/[\s._-]+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?'
}
