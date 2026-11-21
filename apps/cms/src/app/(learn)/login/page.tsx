import { signIn } from '../actions'
import { AuthForm } from '../AuthForm'
import { AuthCard, brandingFor } from '../Branded'
import { learnerSession } from '../../../lms/session'

export const metadata = { title: 'Sign in' }

const safe = (next?: string) => (next && next.startsWith('/') && !next.startsWith('//') ? next : '/me')

// Sign in (whitespacelearning-lms WS6, design SignIn.dc.html): learners sign in
// here; teachers and admins go to the studio, which signs them in with their
// WhiteSpaceLearning account. ?academy=<slug> brands the page.
export default async function SignIn({ searchParams }: { searchParams: Promise<{ next?: string; as?: string; academy?: string }> }) {
  const { next, as, academy } = await searchParams
  const { payload } = await learnerSession()
  const brand = await brandingFor(payload, academy)
  const n = safe(next)
  if (as === 'staff') {
    return (
      <AuthCard brand={brand} tab="staff" next={n}>
        <h1 className="auth-title">Teachers and admins</h1>
        <p className="muted">The studio is where you build courses, upload videos and answer threads. You sign in with your WhiteSpaceLearning account.</p>
        <a className="btn big" href="/admin">
          Open the studio
        </a>
      </AuthCard>
    )
  }
  return (
    <AuthCard brand={brand} tab="learner" next={n}>
      <h1 className="auth-title">Welcome back</h1>
      <p className="muted">
        New here? <a href={`/register?next=${encodeURIComponent(n)}${brand ? `&academy=${brand.slug}` : ''}`}>Create an account</a>.
      </p>
      <AuthForm
        action={signIn}
        next={n}
        submit="Sign in"
        fields={[
          { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
          { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password' },
        ]}
      />
    </AuthCard>
  )
}
