import { describe, expect, it } from 'vitest'
import { caseFailure, casePriority, priorityLevel, registrationFailure, type RegistrationFacts, reviewedCase } from './cases'

const facts = (name: string, voterId: string, zoneId = '1', status: RegistrationFacts['status'] = 'REGULAR') => ({
  name,
  voterId,
  zoneId,
  status,
})

describe('registrationFailure', () => {
  it('tells a system copy, a re-enrollment and a sign of fraud apart', () => {
    const first = facts('Ana Lima', '111')
    expect(registrationFailure(first, facts('ana lima ', '111'))).toBe('system')
    expect(registrationFailure(first, facts('Ana Lima', '222'))).toBe('reenrollment')
    expect(registrationFailure(first, facts('Bia Souza', '111'))).toBe('fraud')
  })
})

describe('caseFailure', () => {
  it('takes the most serious failure of the case', () => {
    expect(caseFailure([facts('Ana', '1'), facts('Ana', '1')])).toBe('system')
    expect(caseFailure([facts('Ana', '1'), facts('Ana', '1'), facts('Ana', '2')])).toBe('reenrollment')
    expect(caseFailure([facts('Ana', '1'), facts('Ana', '2'), facts('Bia', '3')])).toBe('fraud')
  })
})

describe('casePriority', () => {
  it('weighs the failure, the spread over zones, active registrations and the size', () => {
    const system = casePriority([facts('Ana', '1', '1', 'REGULAR'), facts('Ana', '1', '1', 'CANCELED')])
    expect(system).toBe(100)
    expect(priorityLevel(system)).toBe('low')
    const spread = casePriority([facts('Ana', '1', '1'), facts('Ana', '2', '2'), facts('Ana', '3', '3')])
    expect(spread).toBe(200 + 40 + 15 + 5)
    expect(priorityLevel(spread)).toBe('medium')
    expect(priorityLevel(casePriority([facts('Ana', '1'), facts('Bia', '2', '1', 'CANCELED')]))).toBe('high')
  })
})

describe('reviewedCase', () => {
  it('works the case out again without the false matches', () => {
    const plurality = [facts('Ana', '1'), facts('Ana', '2'), facts('Bia', '3')]
    expect(reviewedCase(plurality).failure).toBe('fraud')
    expect(reviewedCase(plurality, [2])).toEqual({ failure: 'reenrollment', priority: casePriority(plurality.slice(0, 2)) })
    expect(reviewedCase(plurality, [1, 2])).toEqual({ failure: 'falseMatch', priority: 0 })
  })
})
