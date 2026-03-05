import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react'
import type { TLShapeId } from 'tldraw'

type PdfPanelContextValue = {
  /** File selected in modal; when set, PdfEmbedEffect will embed it on the canvas and clear this. */
  pendingPdfFile: File | null
  setPendingPdfFile: (file: File | null) => void
  isPanelOpen: boolean
  openPanel: () => void
  closePanel: () => void
  togglePanel: () => void
  /** Shape IDs of embedded PDF page images (one per page), for export. */
  pdfPageShapeIds: TLShapeId[]
  setPdfPageShapeIds: (ids: TLShapeId[]) => void
}

const PdfPanelContext = createContext<PdfPanelContextValue | null>(null)

export function PdfPanelProvider({ children }: { children: React.ReactNode }) {
  const [pendingPdfFile, setPendingPdfFileState] = useState<File | null>(null)
  const [isPanelOpen, setIsPanelOpen] = useState(false)
  const [pdfPageShapeIds, setPdfPageShapeIds] = useState<TLShapeId[]>([])

  const setPendingPdfFile = useCallback((file: File | null) => {
    setPendingPdfFileState(file)
  }, [])

  const openPanel = useCallback(() => setIsPanelOpen(true), [])
  const closePanel = useCallback(() => setIsPanelOpen(false), [])
  const togglePanel = useCallback(() => setIsPanelOpen((o) => !o), [])

  const value = useMemo<PdfPanelContextValue>(
    () => ({
      pendingPdfFile,
      setPendingPdfFile,
      isPanelOpen,
      openPanel,
      closePanel,
      togglePanel,
      pdfPageShapeIds,
      setPdfPageShapeIds,
    }),
    [
      pendingPdfFile,
      setPendingPdfFile,
      isPanelOpen,
      openPanel,
      closePanel,
      togglePanel,
      pdfPageShapeIds,
    ]
  )

  return (
    <PdfPanelContext.Provider value={value}>{children}</PdfPanelContext.Provider>
  )
}

export function usePdfPanel() {
  const ctx = useContext(PdfPanelContext)
  if (!ctx) {
    throw new Error('usePdfPanel must be used within PdfPanelProvider')
  }
  return ctx
}
