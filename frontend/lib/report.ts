import type { RepairResult } from './repairly'

export function nonEmpty(list?: string[] | null): string[] {
  return (list ?? []).filter((s) => typeof s === 'string' && s.trim() !== '')
}

export function buildReport(data: RepairResult): string {
  const lines: string[] = [
    `Repairly report: ${data.likely_issue}`,
    `Confidence: ${Math.round(data.confidence * 100)}% | Seek professional: ${data.seek_professional ? 'Yes' : 'No'}`,
  ]

  const section = (title: string, items: string[], ordered = false) => {
    if (items.length === 0) return
    lines.push('', title.toUpperCase())
    items.forEach((s, i) => lines.push(`${ordered ? `${i + 1}.` : '-'} ${s}`))
  }

  section('Safety warnings', nonEmpty(data.safety_warnings))
  section('Tools', nonEmpty(data.tools))
  section('Steps', nonEmpty(data.steps), true)

  return lines.join('\n')
}
