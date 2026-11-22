'use client'

import { useField } from '@payloadcms/ui'
import type { SelectFieldClientComponent, SelectFieldClientProps } from 'payload'

// A select shown as the design's choices (WS-13): big cards when each option
// needs a sentence ("Free: anyone can enrol"), pills when it is one word.
// Options written "Title: hint" split into a bold title and a muted hint.
// The stored value is the same select, so nothing in the database changes.

type Opt = { label: string; value: string }

function options(field: { options?: unknown }): Opt[] {
  return ((field.options ?? []) as Array<string | { label: unknown; value: string }>).map((o) =>
    typeof o === 'string' ? { label: o, value: o } : { label: typeof o.label === 'string' ? o.label : o.value, value: o.value },
  )
}

function Choices({ variant, ...props }: SelectFieldClientProps & { variant: 'cards' | 'pills' }) {
  const { field, path } = props
  const { value, setValue, showError, errorMessage } = useField<string>({ path: path ?? field.name })
  const label = typeof field.label === 'string' ? field.label : field.name
  const description = typeof field.admin?.description === 'string' ? field.admin.description : undefined
  return (
    <div className={`field-type studio-choices studio-choices--${variant}`}>
      <span className="studio-choices__label" id={`${path}-label`}>
        {label}
      </span>
      {description ? <span className="studio-choices__desc">{description}</span> : null}
      <div role="radiogroup" aria-labelledby={`${path}-label`} className="studio-choices__list">
        {options(field).map((o) => {
          const [title, ...rest] = o.label.split(':')
          const hint = rest.join(':').trim()
          const on = value === o.value
          return (
            <button key={o.value} type="button" role="radio" aria-checked={on} className={on ? 'on' : ''} disabled={field.admin?.readOnly} onClick={() => setValue(o.value)}>
              <span className="studio-choices__title">{title}</span>
              {variant === 'cards' && hint ? <span className="studio-choices__hint">{hint}</span> : null}
            </button>
          )
        })}
      </div>
      {showError && errorMessage ? <span className="studio-choices__err">{errorMessage}</span> : null}
    </div>
  )
}

export const ChoiceCards: SelectFieldClientComponent = (props) => <Choices {...props} variant="cards" />
export const ChoicePills: SelectFieldClientComponent = (props) => <Choices {...props} variant="pills" />
