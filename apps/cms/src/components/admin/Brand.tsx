import { Mark, Wordmark } from '../brand/Wordmark'

// The studio's mark (whitespacelearning-lms WS6): the same WhiteSpaceLearning
// wordmark as the learner app, labelled Studio, in the admin's text colour so
// it follows the light and dark themes.

/** The sign-in and loading screens' logo. */
export function Logo() {
  return (
    <span style={{ color: 'var(--theme-text)' }}>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,800&family=IBM+Plex+Mono:wght@500&display=swap" />
      <Wordmark size={24} suffix="Studio" />
    </span>
  )
}

/** The nav's icon. */
export function Icon() {
  return (
    <span style={{ color: 'var(--theme-text)', display: 'inline-flex' }} title="WhiteSpaceLearning Studio">
      <Mark size={24} />
    </span>
  )
}
