import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import type { PanelId } from './panels'
import { SidePanel } from './SidePanel'

function Harness() {
  const [active, setActive] = useState<PanelId>('base')
  const [open, setOpen] = useState(true)
  return (
    <SidePanel active={active} open={open} onActiveChange={setActive} onOpenChange={setOpen}>
      conteúdo de {active}
    </SidePanel>
  )
}

afterEach(cleanup)

const panel = () => screen.getByRole('tabpanel', { hidden: true })
const closed = () => panel().hasAttribute('inert')

describe('SidePanel', () => {
  it('switches tabs and shows the chosen tab panel', () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('tab', { name: 'Dashboard' }))
    expect(screen.getByRole('tab', { name: 'Dashboard' }).getAttribute('aria-selected')).toBe('true')
    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeTruthy()
  })

  it('collapses when the open tab is tapped and reopens when another is tapped', () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('tab', { name: 'Mapa de fundo' }))
    expect(closed()).toBe(true)
    expect(screen.getAllByRole('tab')).toHaveLength(4)
    fireEvent.click(screen.getByRole('tab', { name: 'Legenda' }))
    expect(closed()).toBe(false)
  })

  it('switches tabs with the arrow keys', () => {
    render(<Harness />)
    const first = screen.getByRole('tab', { name: 'Mapa de fundo' })
    first.focus()
    fireEvent.keyDown(first, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Legenda' }))
    fireEvent.keyDown(document.activeElement!, { key: 'End' })
    expect(screen.getByRole('tab', { name: 'Dashboard' }).getAttribute('aria-selected')).toBe('true')
  })
})
