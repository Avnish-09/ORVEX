import { useEffect, useId, useRef, useState } from 'react'

export type TaxonomyOption = { id: string; name: string; category?: string; aliases?: string[]; custom?: boolean; canonical?: boolean; match_score?: number }
export function uniqueTaxonomySelection(options: TaxonomyOption[]): TaxonomyOption[] {
  return options.filter((option, index) => options.findIndex(candidate => candidate.id === option.id) === index)
}
type Props = {
  kind: string
  label: string
  value: TaxonomyOption[]
  onChange: (value: TaxonomyOption[]) => void
  placeholder?: string
  allowCustom?: boolean
  help?: string
  max?: number
}
const apiUrl = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:8000' : '')

export default function TaxonomySelect({ kind, label, value, onChange, placeholder = 'Type to search', allowCustom = false, help, max = 20 }: Props) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [items, setItems] = useState<TaxonomyOption[]>([])
  const [match, setMatch] = useState('catalog')
  const [active, setActive] = useState(0)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    let current = true
    const controller = new AbortController()
    setLoading(true)
    fetch(`${apiUrl}/api/v1/taxonomy/${encodeURIComponent(kind)}?query=${encodeURIComponent(query)}&limit=12`, { signal: controller.signal })
      .then(async response => response.ok ? response.json() : null)
      .then(data => { if (current && data) { setItems(data.items || []); setMatch(data.match || 'unmatched'); setActive(0) } })
      .catch(() => { if (current) { setItems([]); setMatch('unavailable') } })
      .finally(() => { if (current) setLoading(false) })
    return () => { current = false; controller.abort() }
  }, [kind, query])
  const visible = items.filter(item => !value.some(selected => selected.id === item.id))
  const customName = query.trim()
  const canAddCustom = allowCustom && customName.length > 1 && !value.some(item => item.name.toLowerCase() === customName.toLowerCase())
  function choose(option: TaxonomyOption) {
    if (value.length >= max) return
    onChange(uniqueTaxonomySelection([...value, { ...option, canonical: !option.custom }]).slice(0, max)); setQuery(''); setOpen(false); input.current?.focus()
  }
  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') { event.preventDefault(); setOpen(true); setActive(index => Math.min(index + 1, Math.max(0, visible.length - 1 + Number(canAddCustom)))) }
    else if (event.key === 'ArrowUp') { event.preventDefault(); setActive(index => Math.max(0, index - 1)) }
    else if (event.key === 'Enter' && open) {
      event.preventDefault()
      if (canAddCustom && active === visible.length) choose({ id: `custom:${customName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, name: customName, category: 'Custom', custom: true })
      else if (visible[active]) choose(visible[active])
    } else if (event.key === 'Escape') setOpen(false)
    else if (event.key === 'Backspace' && !query && value.length) onChange(value.slice(0, -1))
  }
  return <div className="taxonomy-field" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false) }}>
    <label htmlFor={`${id}-input`}>{label}</label>
    {help && <small>{help}</small>}
    <div className="taxonomy-control" onClick={() => { input.current?.focus(); setOpen(true) }}>
      {value.map(item => <span className={`taxonomy-chip ${item.custom ? 'custom' : ''}`} key={item.id}>{item.name}{item.custom && <small>custom · unverified</small>}<button type="button" aria-label={`Remove ${item.name}`} onClick={event => { event.stopPropagation(); onChange(value.filter(selected => selected.id !== item.id)) }}>×</button></span>)}
      <input ref={input} id={`${id}-input`} role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={`${id}-list`} aria-activedescendant={open && visible[active] ? `${id}-option-${active}` : undefined} value={query} placeholder={value.length >= max ? `Up to ${max} selected` : placeholder} disabled={value.length >= max} onFocus={() => setOpen(true)} onChange={event => { setQuery(event.target.value); setOpen(true) }} onKeyDown={onKeyDown} />
    </div>
    {open && <ul id={`${id}-list`} role="listbox" aria-label={`${label} suggestions`} className="taxonomy-options">
      {visible.map((item, index) => <li id={`${id}-option-${index}`} role="option" aria-selected={index === active} key={item.id}><button type="button" onMouseEnter={() => setActive(index)} onClick={() => choose(item)}><span>{item.name}</span><small>{item.category}{item.match_score && item.match_score < 1 ? ` · suggestion` : ''}</small></button></li>)}
      {canAddCustom && <li role="option" aria-selected={active === visible.length}><button type="button" onMouseEnter={() => setActive(visible.length)} onClick={() => choose({ id: `custom:${customName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, name: customName, category: 'Custom', custom: true })}><span>Add “{customName}”</span><small>Custom · unverified</small></button></li>}
      {!loading && !visible.length && !canAddCustom && <li className="taxonomy-empty" role="presentation">{match === 'unavailable' ? 'Taxonomy service unavailable. Try again shortly.' : 'No matching entries.'}</li>}
      {loading && <li className="taxonomy-empty" role="presentation">Searching…</li>}
    </ul>}
    <span className="sr-only" aria-live="polite">{value.length} selected.</span>
  </div>
}
