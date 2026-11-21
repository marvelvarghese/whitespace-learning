import { formDeps } from '@/lib/whitespace-learning/form-deps'
import { billingForm } from '@/lib/whitespace-learning/forms'

export const dynamic = 'force-dynamic'

// The Billing & plan page's forms (whitespace-learning-payload-console design §4).
export function POST(request: Request): Promise<Response> {
  return billingForm(request, formDeps)
}
