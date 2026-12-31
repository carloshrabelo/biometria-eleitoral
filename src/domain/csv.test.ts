import { describe, expect, it } from 'vitest'
import { toCsv } from './csv'

describe('toCsv', () => {
  it('separates with ";", quotes what needs it and starts with a BOM', () => {
    expect(
      toCsv(
        ['Caso', 'Nota'],
        [
          ['1A', 'disse "sim"; ok'],
          ['2B', 3],
        ],
      ),
    ).toBe('\uFEFFCaso;Nota\r\n1A;"disse ""sim""; ok"\r\n2B;3\r\n')
  })
})
