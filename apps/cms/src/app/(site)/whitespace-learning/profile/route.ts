import { formDeps } from '@/lib/whitespace-learning/form-deps'
import { profileForm } from '@/lib/whitespace-learning/forms'

export const dynamic = 'force-dynamic'

// The Profile page's form (whitespace-learning-payload-console design §4).
export function POST(request: Request): Promise<Response> {
  return profileForm(request, formDeps)
}
