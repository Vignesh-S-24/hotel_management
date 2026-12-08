import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Loader2, MoreVertical } from 'lucide-react'

const MENU_WIDTH = 200
const ITEM_HEIGHT = 36

/**
 * Row action menu: a "⋮" trigger that opens a list of actions.
 *
 * items: [{ label, icon?, onClick, tone?: 'danger' | 'success', disabled?, loading?, hidden?, divider?, title? }]
 * Items with `hidden: true` are skipped; `divider: true` draws a separator above the item.
 */
export default function CommonActionMenu({ items = [], label = 'Actions', align = 'right', className = '' }) {
  const visible = items.filter((item) => item && !item.hidden)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [pos, setPos] = useState(null)
  const buttonRef = useRef(null)
  const menuRef = useRef(null)
  const menuId = useId()

  const place = useCallback(() => {
    const r = buttonRef.current?.getBoundingClientRect()
    if (!r) return
    const height = visible.length * ITEM_HEIGHT + 8
    const below = window.innerHeight - r.bottom
    const up = below < height && r.top > below
    const left =
      align === 'right'
        ? Math.max(8, r.right - MENU_WIDTH)
        : Math.min(r.left, window.innerWidth - MENU_WIDTH - 8)
    setPos({ left, ...(up ? { bottom: window.innerHeight - r.top + 4 } : { top: r.bottom + 4 }) })
  }, [align, visible.length])

  useLayoutEffect(() => {
    if (open) place()
  }, [open, place])

  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => {
      if (!buttonRef.current?.contains(e.target) && !menuRef.current?.contains(e.target)) setOpen(false)
    }
    const close = () => setOpen(false)
    document.addEventListener('mousedown', onDown)
    window.addEventListener('resize', close)
    window.addEventListener('scroll', close, true)
    return () => {
      document.removeEventListener('mousedown', onDown)
      window.removeEventListener('resize', close)
      window.removeEventListener('scroll', close, true)
    }
  }, [open])

  useEffect(() => {
    if (open) menuRef.current?.querySelector(`[data-index="${active}"]`)?.focus()
  }, [open, active])

  if (visible.length === 0) return null

  const nextEnabled = (from, step) => {
    for (let i = 1; i <= visible.length; i += 1) {
      const idx = (from + step * i + visible.length) % visible.length
      if (!visible[idx].disabled) return idx
    }
    return from
  }

  const show = () => {
    setActive(nextEnabled(-1, 1))
    setOpen(true)
  }

  const run = (item) => {
    if (item.disabled || item.loading) return
    setOpen(false)
    buttonRef.current?.focus()
    item.onClick?.()
  }

  const onMenuKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      setOpen(false)
      buttonRef.current?.focus()
    } else if (e.key === 'Tab') {
      setOpen(false)
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => nextEnabled(i, 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => nextEnabled(i, -1))
    } else if (e.key === 'Home') {
      e.preventDefault()
      setActive(nextEnabled(-1, 1))
    } else if (e.key === 'End') {
      e.preventDefault()
      setActive(nextEnabled(visible.length, -1))
    }
  }

  const toneClass = (item) =>
    item.tone === 'danger'
      ? 'text-error hover:bg-error/10 focus:bg-error/10'
      : item.tone === 'success'
        ? 'text-success hover:bg-success/10 focus:bg-success/10'
        : 'text-text-primary hover:bg-surface-muted focus:bg-surface-muted'

  return (
    // Stop clicks reaching clickable parents (e.g. table rows), including from the portal.
    <div className={`relative inline-flex ${className}`} onClick={(e) => e.stopPropagation()}>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(e) => {
          if (!open && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault()
            show()
          }
        }}
        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border text-text-secondary transition-colors hover:bg-surface-muted hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 ${
          open ? 'border-primary bg-surface-muted text-text-primary' : 'border-border bg-surface'
        }`}
      >
        <MoreVertical className="h-4 w-4" aria-hidden />
      </button>

      {open &&
        pos &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-label={label}
            onKeyDown={onMenuKeyDown}
            onClick={(e) => e.stopPropagation()}
            style={{ position: 'fixed', left: pos.left, top: pos.top, bottom: pos.bottom, width: MENU_WIDTH }}
            className="animate-pop-in z-[70] rounded-lg border border-border bg-surface py-1 shadow-overlay"
          >
            {visible.map((item, i) => {
              const Icon = item.icon
              return (
                <div key={item.label}>
                  {item.divider && i > 0 && <div className="my-1 border-t border-border" role="separator" />}
                  <button
                    type="button"
                    role="menuitem"
                    data-index={i}
                    tabIndex={i === active ? 0 : -1}
                    disabled={item.disabled}
                    title={item.title}
                    onMouseEnter={() => !item.disabled && setActive(i)}
                    onClick={() => run(item)}
                    className={`flex h-9 w-full items-center gap-2.5 px-3 text-left text-sm outline-none transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${toneClass(item)}`}
                  >
                    {item.loading ? (
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden />
                    ) : (
                      Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden />
                    )}
                    <span className="truncate">{item.label}</span>
                  </button>
                </div>
              )
            })}
          </div>,
          document.body,
        )}
    </div>
  )
}
