import { formDeps } from '@/lib/whitespace-learning/form-deps'
import { notificationsForm } from '@/lib/whitespace-learning/forms'

export const dynamic = 'force-dynamic'

// The Notifications page's form (whitespace-learning-payload-console design §4).
export function POST(request: Request): Promise<Response> {
  return notificationsForm(request, formDeps)
}
