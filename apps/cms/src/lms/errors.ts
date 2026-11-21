import { APIError } from 'payload'

/** A learner-facing failure: its message is safe to show, with its HTTP status. */
export class LmsError extends APIError {
  constructor(message: string, status: number) {
    super(message, status, undefined, true)
  }
}
