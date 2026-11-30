// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import TaxonomySelect, { type TaxonomyOption } from './TaxonomySelect'

function Harness({ allowCustom = false }: { allowCustom?: boolean }) {
  const [selected, setSelected] = useState<TaxonomyOption[]>([])
  return <TaxonomySelect kind="skill" label="Skills" value={selected} onChange={setSelected} allowCustom={allowCustom} />
}

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

describe('TaxonomySelect', () => {
  it('supports typo suggestions and keyboard selection', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ match: 'suggestions', items: [{ id: 'python', name: 'Python', category: 'Programming', match_score: 0.72 }] }) }))
    render(<Harness />)
    const input = screen.getByRole('combobox', { name: 'Skills' })
    fireEvent.change(input, { target: { value: 'pytin' } })
    expect(await screen.findByRole('option', { name: /Python/ })).toBeTruthy()
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'Enter' })
    await waitFor(() => expect(screen.getByText('Python')).toBeTruthy())
  })

  it('labels a custom entry as unverified', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ match: 'unmatched', items: [] }) }))
    render(<Harness allowCustom />)
    const input = screen.getByRole('combobox', { name: 'Skills' })
    fireEvent.change(input, { target: { value: 'Rust' } })
    fireEvent.click(await screen.findByRole('button', { name: /Add “Rust”/ }))
    await waitFor(() => expect(screen.getByText('Rust')).toBeTruthy())
    expect(screen.getByText('custom · unverified')).toBeTruthy()
  })
})
