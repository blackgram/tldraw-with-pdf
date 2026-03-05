/**
 * When a shape that is in a pin's attachedShapeIds is translated,
 * we translate the other attached shapes and the pin by the same delta so they
 * move together (works for 1 or more attached shapes). Moving the pin manually
 * off the layers recomputes attachedShapeIds and unbinds them.
 */

import { useEffect } from 'react'
import type { TLShapeId } from 'tldraw'
import { useEditor } from 'tldraw'
import { PIN_SHAPE_TYPE } from './pinTypes'

let isApplyingPinSync = false
const updatedByUs = new Set<string>()

type ShapeRecord = { typeName: string; type?: string; x: number; y: number; props?: { w?: number; h?: number; attachedShapeIds?: string[] } }

function isPin(shape: ShapeRecord): boolean {
  return shape.typeName === 'shape' && shape.type === PIN_SHAPE_TYPE
}

export function PinAttachmentEffect() {
  const editor = useEditor()

  useEffect(() => {
    const store = editor.store
    const unsub = store.listen(
      (entry) => {
        if (isApplyingPinSync || entry.source !== 'user') return
        const { updated } = entry.changes as {
          updated?: Record<string, [ShapeRecord, ShapeRecord]>
        }
        if (!updated) return

        const updatedIds = new Set(Object.keys(updated))
        const syncedPinIdsThisBatch = new Set<string>()

        for (const [recordId, tuple] of Object.entries(updated)) {
          const [prev, next] = tuple
          if (!prev || !next || prev.typeName !== 'shape' || next.typeName !== 'shape') continue

          const shapeId = recordId as TLShapeId

          if (isPin(next)) {
            if (updatedByUs.has(shapeId)) {
              updatedByUs.delete(shapeId)
              continue
            }
            const attached = (next.props?.attachedShapeIds ?? []) as string[]
            const anyAttachedInThisBatch = attached.some((id) => updatedIds.has(id))
            if (anyAttachedInThisBatch) {
              continue
            }
            if (prev.x === next.x && prev.y === next.y) continue
            const w = (next.props?.w ?? 24) / 2
            const h = (next.props?.h ?? 32) / 2
            const centerX = next.x + w
            const centerY = next.y + h
            const shapesUnder = editor.getShapesAtPoint({ x: centerX, y: centerY })
            const attachedIds = shapesUnder
              .filter((s) => s.id !== shapeId && s.type !== PIN_SHAPE_TYPE)
              .map((s) => s.id as TLShapeId)
              .slice(0, 20)
            isApplyingPinSync = true
            try {
              editor.run(() => {
                editor.updateShape({
                  id: shapeId,
                  type: PIN_SHAPE_TYPE,
                  props: {
                    w: next.props?.w ?? 24,
                    h: next.props?.h ?? 32,
                    attachedShapeIds: attachedIds,
                  },
                })
              })
            } finally {
              isApplyingPinSync = false
            }
            continue
          }

          if (prev.x === next.x && prev.y === next.y) continue
          if (updatedByUs.has(shapeId)) {
            updatedByUs.delete(shapeId)
            continue
          }

          const deltaX = next.x - prev.x
          const deltaY = next.y - prev.y
          if (deltaX === 0 && deltaY === 0) continue

          const pageShapes = editor.getCurrentPageShapes()
          const pins = pageShapes.filter((s) => s.type === PIN_SHAPE_TYPE)
          for (const pin of pins) {
            const attached = (pin.props as { attachedShapeIds: string[] }).attachedShapeIds ?? []
            if (attached.length < 1 || !attached.includes(shapeId)) continue

            if (syncedPinIdsThisBatch.has(pin.id)) continue
            syncedPinIdsThisBatch.add(pin.id)

            const others = attached.filter((id) => id !== shapeId)
            const idsToMove = [...others, pin.id]

            for (const id of idsToMove) updatedByUs.add(id)
            isApplyingPinSync = true
            try {
              editor.run(() => {
                const updates = idsToMove
                  .map((id) => {
                    const shape = editor.getShape(id as TLShapeId)
                    if (!shape) return null
                    return {
                      id: id as TLShapeId,
                      type: shape.type,
                      x: shape.x + deltaX,
                      y: shape.y + deltaY,
                    }
                  })
                  .filter((u): u is NonNullable<typeof u> => u !== null)
                if (updates.length > 0) editor.updateShapes(updates)
              })
            } finally {
              isApplyingPinSync = false
            }
            break
          }
        }
      },
      { source: 'user', scope: 'document' }
    )

    return () => {
      unsub()
      updatedByUs.clear()
    }
  }, [editor])

  return null
}
