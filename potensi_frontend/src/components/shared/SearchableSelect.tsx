import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, Loader2, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface SearchableOption {
  value: string
  label: string
  keywords?: string
}

interface SearchableSelectProps {
  id?: string
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  options: readonly SearchableOption[]
  placeholder?: string
  searchPlaceholder?: string
  emptyMessage?: string
  loading?: boolean
  disabled?: boolean
  invalid?: boolean
  className?: string
}

interface DropdownCoords {
  top: number
  left: number
  width: number
  openUpward: boolean
}

export function SearchableSelect({
  id,
  value,
  onChange,
  onBlur,
  options,
  placeholder = 'Pilih opsi…',
  searchPlaceholder = 'Ketik untuk mencari…',
  emptyMessage = 'Pilihan tidak ditemukan.',
  loading = false,
  disabled = false,
  invalid = false,
  className,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [coords, setCoords] = useState<DropdownCoords | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const listboxId = useId()

  const selected = useMemo(
    () => options.find((opt) => opt.value.toLowerCase() === value.trim().toLowerCase()),
    [options, value],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter((opt) => {
      const haystack = `${opt.label} ${opt.keywords ?? ''}`.toLowerCase()
      return haystack.includes(q)
    })
  }, [options, query])

  const closeMenu = useCallback(
    (notifyBlur = false) => {
      setOpen(false)
      setQuery('')
      if (notifyBlur) onBlur?.()
    },
    [onBlur],
  )

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    const estimatedMenuHeight = 300
    const spaceBelow = window.innerHeight - rect.bottom
    const openUpward = spaceBelow < estimatedMenuHeight && rect.top > spaceBelow

    setCoords({
      top: openUpward ? rect.top - 6 : rect.bottom + 6,
      left: rect.left,
      width: rect.width,
      openUpward,
    })
  }, [])

  useLayoutEffect(() => {
    if (!open) return
    updatePosition()
  }, [open, updatePosition])

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => searchInputRef.current?.focus(), 0)

    const handleOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return
      closeMenu(true)
    }

    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    document.addEventListener('mousedown', handleOutside)

    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
      document.removeEventListener('mousedown', handleOutside)
    }
  }, [open, closeMenu, updatePosition])

  const handleSelect = (optionValue: string) => {
    onChange(optionValue)
    closeMenu(true)
    triggerRef.current?.focus()
  }

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      closeMenu(true)
      triggerRef.current?.focus()
      return
    }
    if (!open || filtered.length === 0) return

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((prev) => (prev + 1) % filtered.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const target = filtered[Math.min(activeIndex, filtered.length - 1)]
      if (target) handleSelect(target.value)
    }
  }

  const displayLabel = selected?.label ?? (value.trim() || '')

  return (
    <div className={cn('relative', className)} onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-haspopup="listbox"
        aria-invalid={invalid || undefined}
        disabled={disabled}
        onClick={() => {
          if (disabled) return
          if (open) {
            closeMenu(true)
          } else {
            setQuery('')
            setActiveIndex(0)
            setOpen(true)
          }
        }}
        className={cn(
          'flex h-11 w-full items-center justify-between gap-2 rounded-md border border-border bg-surface px-3.5 text-left text-sm text-foreground shadow-xs transition-colors',
          'focus-visible:border-accent focus-visible:ring-4 focus-visible:ring-ring/20',
          'aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/15',
          'disabled:cursor-not-allowed disabled:opacity-60',
          !displayLabel && 'text-muted-foreground/70',
        )}
      >
        <span className="truncate">{loading && !displayLabel ? 'Memuat data…' : displayLabel || placeholder}</span>
        {loading ? (
          <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" aria-hidden />
        ) : (
          <ChevronDown
            className={cn('size-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')}
            aria-hidden
          />
        )}
      </button>

      {open && coords
        ? createPortal(
            <div
              ref={menuRef}
              onKeyDown={handleKeyDown}
              style={{
                position: 'fixed',
                top: coords.top,
                left: coords.left,
                width: coords.width,
                transform: coords.openUpward ? 'translateY(-100%)' : undefined,
              }}
              className="z-50 overflow-hidden rounded-xl border border-border bg-surface shadow-elevated"
            >
              <div className="flex items-center gap-2 border-b border-border px-3 py-2">
                <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value)
                    setActiveIndex(0)
                  }}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/70"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('')
                      setActiveIndex(0)
                      searchInputRef.current?.focus()
                    }}
                    aria-label="Hapus pencarian"
                    className="rounded p-0.5 text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                  >
                    <X className="size-3.5" aria-hidden />
                  </button>
                ) : null}
              </div>

              <ul id={listboxId} role="listbox" className="max-h-60 overflow-y-auto p-1.5">
                {loading ? (
                  <li className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                    Memuat daftar…
                  </li>
                ) : filtered.length === 0 ? (
                  <li className="py-6 text-center text-sm text-muted-foreground">{emptyMessage}</li>
                ) : (
                  filtered.map((opt, idx) => {
                    const isSelected = selected?.value === opt.value
                    const isActive = idx === activeIndex
                    return (
                      <li key={opt.value} role="option" aria-selected={isSelected}>
                        <button
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => handleSelect(opt.value)}
                          className={cn(
                            'relative flex w-full cursor-pointer items-center rounded-md py-2 pr-8 pl-2.5 text-left text-sm text-foreground transition-colors',
                            isActive && 'bg-surface-muted',
                            isSelected && 'font-semibold text-primary',
                          )}
                        >
                          <span className="truncate">{opt.label}</span>
                          {isSelected ? (
                            <Check className="absolute right-2.5 size-4 text-primary" aria-hidden />
                          ) : null}
                        </button>
                      </li>
                    )
                  })
                )}
              </ul>
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}
