import type { Payload } from 'payload'
import type { ReactNode } from 'react'

// An academy's sign-in branding (whitespacelearning-lms WS6): ?academy=<slug>
// shows that academy's name, logo and accent on the sign-in and sign-up pages.

export type Branding = { name: string; slug: string; logoUrl?: string; accent?: string }

export async function brandingFor(payload: Payload, slug: string | undefined): Promise<Branding | undefined> {
  if (!slug || !/^[a-z0-9-]{1,80}$/.test(slug)) return undefined
  const { docs } = await payload.find({ collection: 'tenants', where: { slug: { equals: slug } }, depth: 0, limit: 1, overrideAccess: false })
  const t = docs[0] as { name?: string; slug?: string; logoUrl?: string | null; accent?: string | null } | undefined
  if (!t?.name || !t.slug) return undefined
  return {
    name: t.name,
    slug: t.slug,
    ...(t.logoUrl && /^https:\/\//.test(t.logoUrl) ? { logoUrl: t.logoUrl } : {}),
    ...(t.accent && /^#[0-9a-fA-F]{6}$/.test(t.accent) ? { accent: t.accent } : {}),
  }
}

export function AuthCard({ brand, tab, next, children }: { brand?: Branding; tab: 'learner' | 'staff'; next: string; children: ReactNode }) {
  const q = (extra: Record<string, string>) => `?${new URLSearchParams({ ...(brand ? { academy: brand.slug } : {}), next, ...extra })}`
  return (
    <div data-page="login" className="auth" style={brand?.accent ? ({ ['--accent' as string]: brand.accent } as React.CSSProperties) : undefined}>
      <div className="auth-card">
        {brand ? (
          <div className="auth-brand">
            {brand.logoUrl ? <img src={brand.logoUrl} alt="" width={40} height={40} /> : null}
            <span>{brand.name}</span>
          </div>
        ) : null}
        <div role="tablist" aria-label="Who is signing in" className="pills auth-tabs">
          <a role="tab" aria-selected={tab === 'learner'} className={tab === 'learner' ? 'pill on' : 'pill'} href={`/login${q({})}`}>
            Learner
          </a>
          <a role="tab" aria-selected={tab === 'staff'} className={tab === 'staff' ? 'pill on' : 'pill'} href={`/login${q({ as: 'staff' })}`}>
            Teacher or admin
          </a>
        </div>
        {children}
      </div>
    </div>
  )
}
