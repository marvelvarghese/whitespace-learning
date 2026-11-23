'use client'

import { useActionState } from 'react'

// The server action checks the form (and, on sign-up, creates the account);
// the browser then signs in through Payload's REST login, which sets the
// session cookie. A cookie set inside a server action never reached the
// browser on Workers, so learners were bounced back to sign-in (WS-14).

import type { FormState } from './actions'

type Field = { name: string; label: string; type: 'text' | 'email' | 'password'; autoComplete: string; hint?: string }

const safeNext = (n: string) => (n.startsWith('/') && !n.startsWith('//') ? n : '/me')

export function AuthForm({
  action,
  fields,
  submit,
  next,
}: {
  action: (prev: FormState, form: FormData) => Promise<FormState>
  fields: Field[]
  submit: string
  next: string
}) {
  const [state, formAction, pending] = useActionState(async (prev: FormState, form: FormData): Promise<FormState> => {
    const checked = await action(prev, form)
    if (!checked.ok) return checked
    const res = await fetch('/api/learners/login', {
      method: 'POST',
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: String(form.get('email') ?? '').trim(), password: String(form.get('password') ?? '') }),
    }).catch((): undefined => undefined)
    if (!res) return { error: 'Could not reach the server. Check your connection and try again.' }
    if (res.status === 401) return { error: 'That email and password do not match an account.' }
    if (res.status === 429 || res.status === 403) return { error: 'Too many attempts. Wait a few minutes, then try again.' }
    if (!res.ok) return { error: 'Something went wrong. Try again.' }
    window.location.assign(safeNext(next))
    return {}
  }, {})
  return (
    <form className="stack" action={formAction}>
      {state.error ? (
        <p className="notice warn" role="alert">
          {state.error}
        </p>
      ) : null}
      <input type="hidden" name="next" value={next} />
      {fields.map((f) => (
        <label key={f.name}>
          {f.label}
          {f.hint ? <span className="hint">{f.hint}</span> : null}
          <input name={f.name} type={f.type} autoComplete={f.autoComplete} required />
        </label>
      ))}
      <button className="btn" type="submit" disabled={pending}>
        {pending ? 'One moment…' : submit}
      </button>
    </form>
  )
}
