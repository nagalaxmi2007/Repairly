'use client'

import { useRef, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import { RepairForm, type RepairFormValues } from './repair-form'
import { LoadingPanel } from './loading-panel'
import { ResultDashboard } from './result-dashboard'
import {
  RepairApiError,
  REQUEST_TIMEOUT_MS,
  newSessionId,
  submitRepair,
  type RepairResult,
} from '@/lib/repairly'

type View =
  | { kind: 'idle' }
  | { kind: 'loading'; startedAt: number }
  | { kind: 'error'; message: string }
  | { kind: 'result'; data: RepairResult }

export function RepairlyApp() {
  const [view, setView] = useState<View>({ kind: 'idle' })
  const [formKey, setFormKey] = useState(0)
  const sectionRef = useRef<HTMLDivElement>(null)
  const sessionIdRef = useRef<string | null>(null)
  const controllerRef = useRef<AbortController | null>(null)
  const cancelledRef = useRef(false)

  const getSessionId = () => {
    if (!sessionIdRef.current) sessionIdRef.current = newSessionId()
    return sessionIdRef.current
  }

  const scrollToTop = () =>
    requestAnimationFrame(() => sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))

  async function handleSubmit(values: RepairFormValues) {
    if (view.kind === 'loading') return
    const controller = new AbortController()
    controllerRef.current = controller
    cancelledRef.current = false
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
    setView({ kind: 'loading', startedAt: Date.now() })
    scrollToTop()

    try {
      const data = await submitRepair(
        {
          sessionId: getSessionId(),
          description: values.description,
          image: values.image,
          language: values.language || undefined,
        },
        controller.signal,
      )
      setView({ kind: 'result', data })
    } catch (err) {
      let message: string
      if (controller.signal.aborted) {
        message = cancelledRef.current
          ? 'You cancelled the request. Your description is still here if you want to try again.'
          : 'The diagnosis took too long and was stopped. Please try again, perhaps with a shorter description or a smaller photo.'
      } else if (err instanceof RepairApiError) {
        message = err.message
      } else {
        message = 'Something went wrong while getting your repair plan. Please try again.'
      }
      setView({ kind: 'error', message })
    } finally {
      clearTimeout(timeout)
      controllerRef.current = null
    }
    scrollToTop()
  }

  function handleCancel() {
    cancelledRef.current = true
    controllerRef.current?.abort()
  }

  function handleNew() {
    setView({ kind: 'idle' })
    setFormKey((k) => k + 1)
    scrollToTop()
  }

  const busy = view.kind === 'loading'
  const showForm = view.kind === 'idle' || view.kind === 'error'

  return (
    <MotionConfig reducedMotion="user">
      <div ref={sectionRef} className="scroll-mt-24" aria-live="polite">
        <div hidden={!showForm}>
          <RepairForm
            key={formKey}
            busy={busy}
            error={view.kind === 'error' ? view.message : null}
            onSubmit={handleSubmit}
          />
        </div>
        {view.kind === 'loading' && <LoadingPanel startedAt={view.startedAt} onCancel={handleCancel} />}
        {view.kind === 'result' && <ResultDashboard data={view.data} onNew={handleNew} />}
      </div>
    </MotionConfig>
  )
}
