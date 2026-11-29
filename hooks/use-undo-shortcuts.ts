'use client'

import { useEffect } from 'react'

/**
 * Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z (or Ctrl+Y) for the open document — including inside a focused form
 * field: in a form this dense, an app-level undo across the whole document is more useful than the
 * browser's native per-field undo, which only ever reverts raw typed characters in isolation.
 *
 * Mounted by the editor only. The document store outlives the editor (it stays alive across the dashboard,
 * gallery and applications board), so listening from there made Ctrl+Z on any page silently undo the CV
 * instead of the text being typed. Fields inside a dialog (the job-offer box, a rename field…) keep
 * their native undo too: they aren't part of the document.
 */
export function useUndoShortcuts(undo: () => void, redo: () => void) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return
      const key = e.key.toLowerCase()
      if (key !== 'z' && key !== 'y') return
      if (e.target instanceof Element && e.target.closest('[role="dialog"], [role="alertdialog"]')) return
      e.preventDefault()
      if (key === 'y' || e.shiftKey) redo()
      else undo()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [undo, redo])
}
