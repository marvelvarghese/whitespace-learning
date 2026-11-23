import { AS_LEARNER_HEADER, WHITESPACE_LEARNING_SESSION_COOKIE, withoutStudioSession } from '@cms/lib/whitespace-learning/cookies'

// A browser signed in to the studio and as a learner (WS-15): learner pages
// authenticate without the studio cookie, so the learner session is the one that counts.
describe('withoutStudioSession', () => {
  it('drops only the studio cookie and marks the request as the learner', () => {
    const h = withoutStudioSession(new Headers({ cookie: `a=1; ${WHITESPACE_LEARNING_SESSION_COOKIE}=tok; payload-token=jwt`, origin: 'https://x.test' }))
    expect(h.get('cookie')).not.toContain(WHITESPACE_LEARNING_SESSION_COOKIE)
    expect(h.get('cookie')).toContain('payload-token=jwt')
    expect(h.get('cookie')).toContain('a=1')
    expect(h.get(AS_LEARNER_HEADER)).toBe('learner')
    expect(h.get('origin')).toBe('https://x.test')
  })
})
