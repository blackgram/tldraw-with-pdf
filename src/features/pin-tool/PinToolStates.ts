import { createShapeId, StateNode, type TLPointerEventInfo, type TLShapeId } from 'tldraw'
import { PIN_SHAPE_TYPE } from './pinTypes'

const PIN_W = 24
const PIN_H = 32

export class PinIdle extends StateNode {
  static override id = 'idle'

  override onPointerDown(info: TLPointerEventInfo) {
    this.parent.transition('pointing', info)
  }

  override onEnter() {
    this.editor.setCursor({ type: 'cross', rotation: 0 })
  }

  override onCancel() {
    this.editor.setCurrentTool('select')
  }
}

export class PinPointing extends StateNode {
  static override id = 'pointing'

  override onPointerUp() {
    this.complete()
  }

  override onCancel() {
    this.parent.transition('idle')
  }

  private complete() {
    const editor = this.editor
    const point = editor.inputs.getOriginPagePoint()

    const id = createShapeId()
    editor.markHistoryStoppingPoint(`creating_pin:${id}`)

    const x = point.x - PIN_W / 2
    const y = point.y - PIN_H / 2

    editor.createShapes([
      {
        id,
        type: PIN_SHAPE_TYPE,
        x,
        y,
        props: {
          w: PIN_W,
          h: PIN_H,
          attachedShapeIds: [],
        },
      },
    ])

    const pinShape = editor.getShape(id)
    if (!pinShape) {
      this.parent.transition('idle')
      return
    }

    const centerX = x + PIN_W / 2
    const centerY = y + PIN_H / 2
    const shapesAtPoint = editor.getShapesAtPoint({ x: centerX, y: centerY })
    const attachedIds: string[] = shapesAtPoint
      .filter((s) => s.id !== id && s.type !== PIN_SHAPE_TYPE)
      .map((s) => s.id as TLShapeId)
      .slice(0, 20)

    if (attachedIds.length > 0) {
      editor.updateShape({
        id,
        type: PIN_SHAPE_TYPE,
        props: {
          w: PIN_W,
          h: PIN_H,
          attachedShapeIds: attachedIds,
        },
      })
    }

    editor.select(id)
    if (editor.getInstanceState().isToolLocked) {
      this.parent.transition('idle')
    } else {
      editor.setCurrentTool('select', {})
    }
  }
}
