/** A CSV cell: quoted when it has the separator, a quote or a line break (the quotes doubled). */
const cell = (value: string | number, separator: string) => {
  const text = String(value)
  return text.includes(separator) || /["\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/**
 * Rows as CSV, a BOM so the accents open right, and CRLF line breaks. The separator: ";" by default (what spreadsheets
 * in Portuguese read, where the comma is the decimal mark); "," for English.
 */
export function toCsv(header: string[], rows: (string | number)[][], separator = ';'): string {
  return `\uFEFF${[header, ...rows].map((row) => row.map((value) => cell(value, separator)).join(separator)).join('\r\n')}\r\n`
}

/** Downloads a text as a file. */
export function download(fileName: string, content: string, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = Object.assign(document.createElement('a'), { href: url, download: fileName })
  link.click()
  URL.revokeObjectURL(url)
}
