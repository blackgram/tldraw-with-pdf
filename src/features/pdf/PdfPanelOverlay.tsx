import { useCallback } from 'react'
import { createPortal } from 'react-dom'
import { PdfDropzone } from './PdfDropzone'
import { PdfEmbedEffect } from './PdfEmbedEffect'
import { usePdfPanel } from './PdfPanelContext'

/**
 * Renders a centered modal for choosing a PDF. On select, sets pendingPdfFile and closes;
 * PdfEmbedEffect then embeds the PDF as image shapes on the canvas.
 */
export function PdfPanelOverlay() {
  const { setPendingPdfFile, isPanelOpen, closePanel } = usePdfPanel()

  const handleFileSelect = useCallback(
    (file: File) => {
      setPendingPdfFile(file)
      closePanel()
    },
    [setPendingPdfFile, closePanel]
  )

  const modal = isPanelOpen && (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="PDF"
      onClick={closePanel}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-700">
          <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            PDF
          </h2>
          <button
            type="button"
            onClick={closePanel}
            className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-300"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-auto p-4">
            <PdfDropzone onFileSelect={handleFileSelect} />
            <p className="mt-3 text-center text-xs text-slate-500">
              PDF pages will be added to the canvas for annotation. You can then export per page or all pages.
            </p>
          </div>
      </div>
    </div>
  )

  return (
    <>
      <PdfEmbedEffect />
      {modal && createPortal(modal, document.body)}
    </>
  )
}
