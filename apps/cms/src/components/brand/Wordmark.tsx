// The WhiteSpaceLearning mark (whitespacelearning-lms WS6, design header): a
// whiteboard on an easel with an amber marker stroke, beside the wordmark in
// Bricolage Grotesque 800, "Learning" in amber. One component for the learner
// app and the studio, so the header is the same everywhere.

export function Mark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" aria-hidden="true">
      <rect x="2" y="3" width="22" height="16" rx="3" fill="#FFFFFF" stroke="currentColor" strokeWidth="1.6" />
      <path d="M7 14c2-3 4-3 6-1s4 1 6-3" fill="none" stroke="#B8862F" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M9 19l-2 4M17 19l2 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

export function Wordmark({ size = 20, suffix }: { size?: number; suffix?: string }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <Mark size={Math.round(size * 1.3)} />
      <span style={{ fontFamily: "'Bricolage Grotesque', 'Hanken Grotesk', system-ui, sans-serif", fontSize: size, fontWeight: 800, letterSpacing: '-0.035em' }}>
        WhiteSpace<span style={{ fontWeight: 500, color: '#B8862F' }}>Learning</span>
      </span>
      {suffix ? (
        <span style={{ fontFamily: "'IBM Plex Mono', ui-monospace, monospace", fontSize: Math.round(size * 0.48), letterSpacing: '.1em', textTransform: 'uppercase', opacity: 0.7 }}>{suffix}</span>
      ) : null}
    </span>
  )
}

/** Fonts the design uses, in one stylesheet link. */
export const FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,800&family=Caveat:wght@500;600&family=Hanken+Grotesk:wght@400;500;600&family=IBM+Plex+Mono:wght@500&family=Lora:ital,wght@0,400;0,500;1,400&display=swap'
