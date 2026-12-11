import { useEffect, useRef } from 'react'

const FOCUSABLE = 'a[href],button:not([disabled]),textarea,input:not([disabled]),select,[tabindex]:not([tabindex="-1"])'

// Open dialogs, oldest first. Only the topmost one reacts to Escape / Tab,
// so a modal opened on top of another closes on its own.
const openStack = []

// Shared modal/drawer behaviour: Escape to close, body scroll lock,
// initial focus, focus trap and focus restore.
export function useDialogBehavior(open, onClose) {
  const panelRef = useRef(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    if (!open) return undefined
    const token = {}
    openStack.push(token)
    const previous = document.activeElement
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'

    const panel = panelRef.current
    const first = panel?.querySelector('[data-autofocus]') ?? panel?.querySelector(FOCUSABLE)
    ;(first ?? panel)?.focus()

    const onKey = (e) => {
      if (openStack[openStack.length - 1] !== token) return
      if (e.key === 'Escape') {
        e.stopPropagation()
        closeRef.current?.()
      }
      if (e.key === 'Tab' && panel) {
        const nodes = [...panel.querySelectorAll(FOCUSABLE)]
        if (!nodes.length) return
        const [head, tail] = [nodes[0], nodes[nodes.length - 1]]
        if (e.shiftKey && document.activeElement === head) {
          e.preventDefault()
          tail.focus()
        } else if (!e.shiftKey && document.activeElement === tail) {
          e.preventDefault()
          head.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      openStack.splice(openStack.indexOf(token), 1)
      document.body.style.overflow = overflow
      previous?.focus?.()
    }
  }, [open])

  return panelRef
}
