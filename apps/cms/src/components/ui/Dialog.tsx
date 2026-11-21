'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'

// Dialog (WS-10): a centred modal on the native <dialog>, so focus is trapped,
// Esc closes it, and the page behind is inert. useConfirm() gives a promise
// based confirm() that replaces window.confirm across the app.

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  actions,
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: ReactNode
  children?: ReactNode
  actions?: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      className="ui-dialog"
      aria-labelledby="ui-dialog-title"
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onMouseDown={(e) => {
        if (e.target === ref.current) onClose()
      }}
    >
      {open ? (
        <div className="ui-dialog-body">
          <div className="ui-dialog-head">
            <h2 id="ui-dialog-title" className="ui-dialog-title">
              {title}
            </h2>
            <button type="button" className="ui-dialog-close" aria-label="Close" onClick={onClose}>
              ×
            </button>
          </div>
          {description ? <p className="ui-dialog-desc">{description}</p> : null}
          {children}
          {actions ? <div className="ui-dialog-actions">{actions}</div> : null}
        </div>
      ) : null}
    </dialog>
  )
}

type ConfirmOptions = { title: string; description?: string; confirm?: string; danger?: boolean }
const ConfirmContext = createContext<(o: ConfirmOptions) => Promise<boolean>>(async () => false)

/** Wrap a page (the learner layout does) so useConfirm() works anywhere below it. */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [req, setReq] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | undefined>()
  const confirm = useCallback((o: ConfirmOptions) => new Promise<boolean>((resolve) => setReq({ ...o, resolve })), [])
  const done = (v: boolean) => {
    req?.resolve(v)
    setReq(undefined)
  }
  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Dialog
        open={!!req}
        onClose={() => done(false)}
        title={req?.title ?? ''}
        description={req?.description}
        actions={
          <>
            <button type="button" className="ui-btn secondary" onClick={() => done(false)}>
              Cancel
            </button>
            <button type="button" className={req?.danger ? 'ui-btn danger' : 'ui-btn'} onClick={() => done(true)}>
              {req?.confirm ?? 'OK'}
            </button>
          </>
        }
      />
    </ConfirmContext.Provider>
  )
}

export const useConfirm = () => useContext(ConfirmContext)
