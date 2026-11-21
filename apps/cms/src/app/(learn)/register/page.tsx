import { register } from '../actions'
import { AuthForm } from '../AuthForm'
import { AuthCard, brandingFor } from '../Branded'
import { learnerSession } from '../../../lms/session'

export const metadata = { title: 'Create an account' }

const safe = (next?: string) => (next && next.startsWith('/') && !next.startsWith('//') ? next : '/me')

export default async function Register({ searchParams }: { searchParams: Promise<{ next?: string; academy?: string }> }) {
  const { next, academy } = await searchParams
  const { payload } = await learnerSession()
  const brand = await brandingFor(payload, academy)
  return (
    <AuthCard brand={brand} tab="learner" next={safe(next)}>
      <h1 className="auth-title">Create your account</h1>
      <p className="muted">
        Already have one? <a href={`/login?next=${encodeURIComponent(safe(next))}${brand ? `&academy=${brand.slug}` : ''}`}>Sign in</a>.
      </p>
      <AuthForm
        action={register}
        next={safe(next)}
        submit="Create account"
        fields={[
          { name: 'name', label: 'Your name', type: 'text', autoComplete: 'name', hint: 'As it should appear on your certificates.' },
          { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
          { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', hint: 'At least 10 characters.' },
        ]}
      />
    </AuthCard>
  )
}
