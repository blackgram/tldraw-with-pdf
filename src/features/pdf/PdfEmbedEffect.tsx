import { useEffect, useRef } from 'react'
import {
  AssetRecordType,
  createShapeId,
  useEditor,
  type TLAsset,
  type TLShapeId,
} from 'tldraw'
import { getDocument } from 'pdfjs-dist'
import './pdfWorker'
import { usePdfPanel } from './PdfPanelContext'

const SCALE = 1.5

/**
 * When pendingPdfFile is set, embeds each PDF page as an image shape on the canvas,
 * stacked vertically. Runs inside Tldraw so it has access to the editor.
 */
export function PdfEmbedEffect() {
  const editor = useEditor()
  const { pendingPdfFile, setPendingPdfFile, setPdfPageShapeIds } =
    usePdfPanel()
  const embeddingRef = useRef(false)

  useEffect(() => {
    if (!pendingPdfFile || embeddingRef.current) return
    embeddingRef.current = true

    const run = async () => {
      try {
        const arrayBuffer = await pendingPdfFile.arrayBuffer()
        const pdf = await getDocument({ data: arrayBuffer }).promise
        const numPages = pdf.numPages
        /** Data URLs (data:image/png;base64,...) - tldraw asset validator rejects blob: URLs */
        const dataUrls: string[] = []
        const pageDimensions: { w: number; h: number }[] = []

        for (let i = 1; i <= numPages; i++) {
          const page = await pdf.getPage(i)
          const viewport = page.getViewport({ scale: SCALE })
          const canvas = document.createElement('canvas')
          canvas.width = viewport.width
          canvas.height = viewport.height
          const ctx = canvas.getContext('2d')
          if (!ctx) continue
          await page.render({
            canvasContext: ctx,
            canvas,
            viewport,
          }).promise
          dataUrls.push(canvas.toDataURL('image/png'))
          pageDimensions.push({ w: viewport.width, h: viewport.height })
        }

        const shapeIds: TLShapeId[] = []
        editor.run(() => {
          const currentPageId = editor.getCurrentPageId()
          const assets: Array<{
            id: ReturnType<typeof AssetRecordType.createId>
            type: 'image'
            typeName: 'asset'
            props: { src: string; w: number; h: number; mimeType: string; name: string; isAnimated: boolean }
            meta: object
          }> = []
          const shapes: Array<{
            id: TLShapeId
            type: 'image'
            x: number
            y: number
            parentId: typeof currentPageId
            props: { assetId: ReturnType<typeof AssetRecordType.createId>; w: number; h: number }
          }> = []
          let y = 0
          const padding = 20

          for (let i = 0; i < dataUrls.length; i++) {
            const assetId = AssetRecordType.createId()
            const shapeId = createShapeId() as TLShapeId
            const { w, h } = pageDimensions[i]!
            assets.push({
              id: assetId,
              type: 'image',
              typeName: 'asset',
              props: {
                src: dataUrls[i]!,
                w,
                h,
                mimeType: 'image/png',
                name: `Page ${i + 1}`,
                isAnimated: false as const,
              },
              meta: {},
            })
            shapes.push({
              id: shapeId,
              type: 'image',
              x: padding,
              y: padding + y,
              parentId: currentPageId,
              props: { assetId, w, h },
            })
            shapeIds.push(shapeId)
            y += h + padding
          }

          editor.createAssets(assets as TLAsset[])
          editor.createShapes(shapes)
          setPdfPageShapeIds(shapeIds)
          const camera = editor.getCamera()
          editor.setCamera({ ...camera, z: 1 }, { animation: { duration: 300 } })
        })

      } catch (e) {
        console.error('Failed to embed PDF', e)
      } finally {
        setPendingPdfFile(null)
        embeddingRef.current = false
      }
    }

    run()
  }, [pendingPdfFile, editor, setPendingPdfFile, setPdfPageShapeIds])

  return null
}
