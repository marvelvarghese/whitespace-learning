import { Tenants } from '@cms/collections/lms/Tenants'

// WS6 (whitespacelearning-lms): an academy brands its own sign-in page with a
// logo and an accent colour; both are validated so nothing unsafe reaches it.

const field = (name: string) => Tenants.fields.find((f) => 'name' in f && f.name === name) as { validate: (v: string | null) => true | string }

describe('academy branding', () => {
  it('takes an https logo and a 6-digit hex accent, or nothing', () => {
    expect(field('logoUrl').validate('https://cdn.example/logo.png')).toBe(true)
    expect(field('logoUrl').validate(null)).toBe(true)
    expect(field('logoUrl').validate('http://cdn.example/logo.png')).toMatch(/https/)
    expect(field('logoUrl').validate('javascript:alert(1)')).toMatch(/https/)
    expect(field('logoUrl').validate('https://x/"onerror=1')).toMatch(/https/)
    expect(field('accent').validate('#2F6F73')).toBe(true)
    expect(field('accent').validate('red; background:url(x)')).toMatch(/hex/)
  })
})
