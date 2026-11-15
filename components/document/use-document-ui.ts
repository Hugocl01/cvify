'use client'

import { useState } from 'react'

/** Which of the editor's dialogs are open, and the rename field. Shared by the CV and the letter editor. */
export function useDocumentUi() {
  const [confirmSampleOpen, setConfirmSampleOpen] = useState(false)
  const [renameOpen, setRenameOpen] = useState(false)
  const [renameValue, setRenameValue] = useState('')
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [trackOpen, setTrackOpen] = useState(false)

  return {
    confirmSampleOpen, setConfirmSampleOpen,
    renameOpen, setRenameOpen,
    renameValue, setRenameValue,
    deleteOpen, setDeleteOpen,
    shareOpen, setShareOpen,
    historyOpen, setHistoryOpen,
    trackOpen, setTrackOpen,
    openRename: (currentName: string) => {
      setRenameValue(currentName)
      setRenameOpen(true)
    },
  }
}

export type DocumentUi = ReturnType<typeof useDocumentUi>
