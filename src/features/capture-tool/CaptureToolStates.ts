import { Box, exportAs, StateNode, type TLPointerEventInfo, type TLShapeId } from 'tldraw'

const MIN_SIZE = 8

export class CaptureIdle extends StateNode {
  static override id = 'idle'

  override onPointerDown(info: TLPointerEventInfo) {
    this.parent.transition('pointing', info)
  }

  override onEnter() {
    this.editor.setCursor({ type: 'cross', rotation: 0 })
    this.editor.updateInstanceState({ brush: null })
  }

  override onCancel() {
    this.editor.updateInstanceState({ brush: null })
    this.editor.setCurrentTool('select')
  }
}

export class CapturePointing extends StateNode {
  static override id = 'pointing'

  override onPointerMove() {
    const editor = this.editor
    const origin = editor.inputs.getOriginPagePoint()
    const current = editor.inputs.getCurrentPagePoint()
    const brush = Box.FromPoints([origin, current])
    const currentBrush = editor.getInstanceState().brush
    if (!currentBrush || brush.x !== currentBrush.x || brush.y !== currentBrush.y || brush.w !== currentBrush.w || brush.h !== currentBrush.h) {
      editor.updateInstanceState({ brush: { ...brush.toJson() } })
    }
  }

  override onPointerUp() {
    this.complete()
  }

  override onExit() {
    this.editor.updateInstanceState({ brush: null })
  }

  override onCancel() {
    this.parent.transition('idle')
  }

  private async complete() {
    const editor = this.editor
    const origin = editor.inputs.getOriginPagePoint()
    const current = editor.inputs.getCurrentPagePoint()
    const box = Box.FromPoints([origin, current])

    editor.updateInstanceState({ brush: null })

    if (box.width < MIN_SIZE || box.height < MIN_SIZE) {
      if (editor.getInstanceState().isToolLocked) {
        this.parent.transition('idle')
      } else {
        editor.setCurrentTool('select', {})
      }
      return
    }

    try {
      const ids = Array.from(editor.getCurrentPageShapeIds()) as TLShapeId[]
      const name = `capture-${Date.now()}`
      await exportAs(editor, ids, {
        format: 'png',
        name,
        bounds: box,
      })
    } catch (e) {
      console.error('Capture export failed:', e)
    }

    if (editor.getInstanceState().isToolLocked) {
      this.parent.transition('idle')
    } else {
      editor.setCurrentTool('select', {})
    }
  }
}
