import { format } from 'date-fns'
import { nanoid } from 'nanoid'

export function generateId(): string {
  return nanoid(12)
}

export function formatDate(timestamp: number | string | null | undefined): string {
  if (timestamp == null) return ''
  const d = new Date(timestamp)
  if (isNaN(d.getTime())) return ''
  return format(d, 'MMM d, yyyy')
}

export function formatDateTime(timestamp: number | string | null | undefined): string {
  if (timestamp == null) return ''
  const d = new Date(timestamp)
  if (isNaN(d.getTime())) return ''
  return format(d, 'MMM d, yyyy h:mm a')
}

export async function copyToClipboard(text: string): Promise<void> {
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(text)
  } else {
    // Fallback for older browsers
    const el = document.createElement('textarea')
    el.value = text
    el.style.position = 'fixed'
    el.style.opacity = '0'
    document.body.appendChild(el)
    el.select()
    document.execCommand('copy')
    document.body.removeChild(el)
  }
}

export function exportToCsv(
  rows: Record<string, string | number | null | undefined>[],
  filename: string
): void {
  if (rows.length === 0) return
  const headers = Object.keys(rows[0])
  const csvRows = [
    headers.join(','),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const val = String(row[h] ?? '')
          return val.includes(',') ? `"${val}"` : val
        })
        .join(',')
    ),
  ]
  const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}
