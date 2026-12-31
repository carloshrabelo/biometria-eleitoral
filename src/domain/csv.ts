/** A CSV cell: quoted when it has a separator, a quote or a line break (the quotes doubled). */
const cell = (value: string | number) => {
  const text = String(value)
  return /[;"\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/**
 * Rows as CSV with ";" between cells (what spreadsheets in Portuguese read), a BOM so the accents open right, and CRLF
 * line breaks.
 */
export function toCsv(header: string[], rows: (string | number)[][]): string {
  return `\uFEFF${[header, ...rows].map((row) => row.map(cell).join(';')).join('\r\n')}\r\n`
}

/** Downloads a text as a file. */
export function download(fileName: string, content: string, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = Object.assign(document.createElement('a'), { href: url, download: fileName })
  link.click()
  URL.revokeObjectURL(url)
}
