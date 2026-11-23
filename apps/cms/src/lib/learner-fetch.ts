// fetch for the learner app's own API calls (WS-15): marks the request as the
// learner's, so a browser also signed in to the studio still acts as the learner.
export function learnerFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers)
  headers.set('x-whitespace-learning-as', 'learner')
  return fetch(input, { credentials: 'include', ...init, headers })
}
