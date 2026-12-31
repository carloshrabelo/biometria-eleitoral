const numero = new Intl.NumberFormat('pt-BR')

/** An integer in the Brazilian format: 1.376.180. */
export function formatNumber(value: number) {
  return numero.format(value)
}

/** The voter ID with the 12-digit mask: 0000 0000 0000. Accepts the number with or without the mask. */
export function formatVoterId(voterId: string) {
  const digits = voterId.replace(/\D/g, '').padStart(12, '0').slice(-12)
  return digits.replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3')
}

/** The voter ID with the mask and the last 4 digits hidden: 0000 0000 ••••. */
export function maskVoterId(voterId: string) {
  return formatVoterId(voterId).replace(/\d{4}$/, '••••')
}
