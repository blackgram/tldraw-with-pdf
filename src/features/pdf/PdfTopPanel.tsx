import { useCallback, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { jsPDF } from 'jspdf'
import { TldrawUiButton } from 'tldraw'
import { Box, exportAs, useEditor } from 'tldraw'
import { usePdfPanel } from './PdfPanelContext'

const MM_PER_INCH = 25.4
const PX_PER_INCH = 96

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result as string)
    r.onerror = reject
    r.readAsDataURL(blob)
  })
}

function boxesOverlap(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number }
): boolean {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  )
}

/**
 * Top bar: Open PDF (opens modal to pick file; PDF is embedded as image shapes)
 * and Export (per page or all pages with annotations).
 */
export function PdfTopPanel() {
  const editor = useEditor()
  const { openPanel, pdfPageShapeIds } = usePdfPanel()
  const [exportMenuOpen, setExportMenuOpen] = useState(false)
  const exportTriggerRef = useRef<HTMLDivElement | null>(null)

  const handleExportCurrentPage = useCallback(async () => {
    try {
      const selected = Array.from(editor.getSelectedShapeIds())
      const padding = 40

      // If exactly one PDF page shape is selected, export that page with annotations
      if (
        selected.length === 1 &&
        pdfPageShapeIds.includes(selected[0]!)
      ) {
        const pageShapeId = selected[0]!
        const bounds = editor.getShapePageBounds(pageShapeId)
        if (!bounds) return
        const expanded = new Box(
          bounds.x - padding,
          bounds.y - padding,
          bounds.w + padding * 2,
          bounds.h + padding * 2
        )
        const pageIds = Array.from(editor.getCurrentPageShapeIds())
        const shapeIds = pageIds.filter((id) => {
          const b = editor.getShapePageBounds(id)
          return b && boxesOverlap(expanded, b)
        })
        if (shapeIds.length === 0) return
        await exportAs(editor, shapeIds, {
          format: 'png',
          name: 'page',
          bounds: expanded,
        })
      } else {
        const ids =
          selected.length > 0
            ? selected
            : Array.from(editor.getCurrentPageShapeIds())
        if (ids.length === 0) return
        await exportAs(editor, ids, { format: 'png', name: 'page' })
      }
    } catch (e) {
      console.error('Export failed:', e)
    } finally {
      setExportMenuOpen(false)
    }
  }, [editor, pdfPageShapeIds])

  const handleExportAllPages = useCallback(async () => {
    if (pdfPageShapeIds.length === 0) {
      setExportMenuOpen(false)
      return
    }
    try {
      const padding = 40
      const pageIds = Array.from(editor.getCurrentPageShapeIds())
      const blobs: Blob[] = []

      for (let i = 0; i < pdfPageShapeIds.length; i++) {
        const pageShapeId = pdfPageShapeIds[i]!
        const bounds = editor.getShapePageBounds(pageShapeId)
        if (!bounds) continue
        const expanded = new Box(
          bounds.x - padding,
          bounds.y - padding,
          bounds.w + padding * 2,
          bounds.h + padding * 2
        )
        const shapeIds = pageIds.filter((id) => {
          const b = editor.getShapePageBounds(id)
          return b && boxesOverlap(expanded, b)
        })
        if (shapeIds.length === 0) continue
        const { blob } = await editor.toImage(shapeIds, {
          format: 'png',
          bounds: expanded,
        })
        blobs.push(blob)
      }

      if (blobs.length === 0) {
        setExportMenuOpen(false)
        return
      }

      const firstBlob = blobs[0]!
      const firstBitmap = await createImageBitmap(firstBlob)
      const firstWMm = (firstBitmap.width * MM_PER_INCH) / PX_PER_INCH
      const firstHMm = (firstBitmap.height * MM_PER_INCH) / PX_PER_INCH
      firstBitmap.close()

      const doc = new jsPDF({ unit: 'mm', format: [firstWMm, firstHMm] })
      doc.addImage(await blobToDataUrl(firstBlob), 'PNG', 0, 0, firstWMm, firstHMm)

      for (let i = 1; i < blobs.length; i++) {
        const dataUrl = await blobToDataUrl(blobs[i]!)
        const bitmap = await createImageBitmap(blobs[i]!)
        const wMm = (bitmap.width * MM_PER_INCH) / PX_PER_INCH
        const hMm = (bitmap.height * MM_PER_INCH) / PX_PER_INCH
        bitmap.close()
        doc.addPage([wMm, hMm])
        doc.addImage(dataUrl, 'PNG', 0, 0, wMm, hMm)
      }
      doc.save('export.pdf')
    } catch (e) {
      console.error('Export failed:', e)
    } finally {
      setExportMenuOpen(false)
    }
  }, [editor, pdfPageShapeIds])

  const menuRect = exportTriggerRef.current?.getBoundingClientRect()

  const exportDropdown =
    exportMenuOpen && menuRect
      ? createPortal(
          <>
            <div
              className="fixed inset-0 z-[9998]"
              aria-hidden
              onClick={() => setExportMenuOpen(false)}
            />
            <div
              role="menu"
              aria-label="Export options"
              className="fixed z-[9999] min-w-[200px] rounded-lg border border-slate-200 bg-white py-1 shadow-xl"
              style={{
                top: menuRect.bottom + 6,
                left: Math.min(menuRect.left, window.innerWidth - 220),
              }}
            >
              <button
                type="button"
                role="menuitem"
                className="block w-full px-4 py-2.5 text-left text-sm font-medium text-slate-800 hover:bg-slate-100"
                onClick={handleExportCurrentPage}
              >
                Export selection / page
              </button>
              <button
                type="button"
                role="menuitem"
                className="block w-full px-4 py-2.5 text-left text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-50 disabled:hover:bg-transparent"
                onClick={handleExportAllPages}
                disabled={pdfPageShapeIds.length === 0}
              >
                Export all pages (with annotations)
              </button>
            </div>
          </>,
          document.body
        )
      : null

  return (
    <div className="tlui-menu-zone flex items-center gap-1">
      <TldrawUiButton
        type="normal"
        onClick={openPanel}
        title="Open PDF"
        className="tlui-button"
      >
        <span className="tlui-button__label">Open PDF</span>
      </TldrawUiButton>
      <div ref={exportTriggerRef} className="relative inline-block">
        <TldrawUiButton
          type="normal"
          onClick={() => setExportMenuOpen((o) => !o)}
          title="Export"
          className="tlui-button"
        >
          <span className="tlui-button__label">Export PDF</span>
        </TldrawUiButton>
      </div>
      {exportDropdown}
    </div>
  )
}
