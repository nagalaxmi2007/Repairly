export type RepairResult = {
  likely_issue: string
  confidence: number
  tools: string[]
  steps: string[]
  safety_warnings: string[]
  seek_professional: boolean
}

export const MIN_DESCRIPTION = 10
export const MAX_DESCRIPTION = 1000
export const MAX_IMAGE_MB = 5
export const MAX_IMAGE_BYTES = MAX_IMAGE_MB * 1024 * 1024
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const

export const API_BASE = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000').replace(/\/+$/, '')
export const REPAIRS_ENDPOINT = `${API_BASE}/api/v1/repairs`

export const REQUEST_TIMEOUT_MS = 200_000

export class RepairApiError extends Error {}

function formatDetail(detail: unknown): string | null {
  if (!detail) return null
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    const parts = detail
      .map((d) => {
        if (typeof d === 'string') return d
        if (d && typeof d === 'object' && 'msg' in d) {
          const loc = Array.isArray((d as { loc?: unknown }).loc)
            ? ((d as { loc: unknown[] }).loc.filter((l) => l !== 'body').join('.') as string)
            : ''
          return loc ? `${loc}: ${(d as { msg: string }).msg}` : (d as { msg: string }).msg
        }
        return JSON.stringify(d)
      })
      .filter(Boolean)
    return parts.join('; ') || null
  }
  if (typeof detail === 'object') return JSON.stringify(detail)
  return String(detail)
}

function toTextList(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is string => typeof item === 'string' && item.trim() !== '')
}

function parseRepairResult(data: unknown): RepairResult {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new RepairApiError('The server sent a response that could not be read.')
  }

  const record = data as Record<string, unknown>
  const likelyIssue = typeof record.likely_issue === 'string' ? record.likely_issue.trim() : ''
  if (!likelyIssue) {
    throw new RepairApiError('The server response did not include a likely issue.')
  }

  const rawConfidence = typeof record.confidence === 'number' ? record.confidence : Number(record.confidence)
  if (!Number.isFinite(rawConfidence)) {
    throw new RepairApiError('The server response did not include a valid confidence score.')
  }

  return {
    likely_issue: likelyIssue,
    confidence: Math.min(1, Math.max(0, rawConfidence)),
    tools: toTextList(record.tools),
    steps: toTextList(record.steps),
    safety_warnings: toTextList(record.safety_warnings),
    seek_professional: record.seek_professional === true,
  }
}

export async function submitRepair(
  input: { sessionId: string; description: string; image?: File | null; language?: string },
  signal: AbortSignal,
): Promise<RepairResult> {
  const body = new FormData()
  body.append('session_id', input.sessionId)
  body.append('description', input.description)
  if (input.image) body.append('image', input.image)
  if (input.language) body.append('language', input.language)

  let res: Response
  try {
    res = await fetch(REPAIRS_ENDPOINT, { method: 'POST', body, signal })
  } catch (err) {
    if (signal.aborted) throw err
    throw new RepairApiError(
      `Couldn't reach the Repairly server at ${API_BASE}. Check that it's running and reachable from this browser.`,
    )
  }

  let data: unknown = null
  const text = await res.text()
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }

  if (!res.ok) {
    const detail =
      data && typeof data === 'object' && 'detail' in data
        ? formatDetail((data as { detail: unknown }).detail)
        : null
    throw new RepairApiError(detail || `The server responded with an error (${res.status} ${res.statusText}).`)
  }

  return parseRepairResult(data)
}

export function newSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}
