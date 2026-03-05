import { useEffect, useRef, useState } from 'react'
import { getDocument } from 'pdfjs-dist'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import './pdfWorker'

type PdfViewerProps = {
  file: File
  className?: string
}

function PdfPage({
  pdf,
  pageNumber,
}: {
  pdf: PDFDocumentProxy
  pageNumber: number
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    let cancelled = false
    const canvas = canvasRef.current
    if (!canvas || !pdf) return

    pdf.getPage(pageNumber).then((page) => {
      if (cancelled) return
      const viewport = page.getViewport({ scale: 1.5 })
      canvas.height = viewport.height
      canvas.width = viewport.width
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const renderTask = page.render({
        canvasContext: ctx,
        canvas,
        viewport,
      })
      return renderTask.promise
    })

    return () => {
      cancelled = true
    }
  }, [pdf, pageNumber])

  return (
    <div className="flex justify-center bg-slate-100 dark:bg-slate-900">
      <canvas ref={canvasRef} />
    </div>
  )
}

export function PdfViewer({ file, className = '' }: PdfViewerProps) {
  const [error, setError] = useState<string | null>(null)
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null)
  const [numPages, setNumPages] = useState(0)

  useEffect(() => {
    let cancelled = false
    setError(null)
    setPdf(null)
    setNumPages(0)

    const load = async () => {
      try {
        const arrayBuffer = await file.arrayBuffer()
        const loadingTask = getDocument({ data: arrayBuffer })
        const doc = await loadingTask.promise
        if (cancelled) return
        setPdf(doc)
        setNumPages(doc.numPages)
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Failed to load PDF')
        }
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [file])

  if (error) {
    return (
      <div
        className={`rounded-lg border border-red-200 bg-red-50 p-4 text-red-800 dark:border-red-800 dark:bg-red-950/30 dark:text-red-200 ${className}`}
        role="alert"
      >
        {error}
      </div>
    )
  }

  return (
    <div
      className={`overflow-auto ${className}`}
      aria-label={`PDF viewer, ${numPages} page${numPages === 1 ? '' : 's'}`}
    >
      {numPages === 0 && (
        <div className="flex items-center justify-center p-6 text-slate-500">
          Loading PDF…
        </div>
      )}
      {pdf &&
        Array.from({ length: numPages }, (_, i) => (
          <PdfPage key={i} pdf={pdf} pageNumber={i + 1} />
        ))}
    </div>
  )
}
