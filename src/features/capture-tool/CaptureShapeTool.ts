import { StateNode, type TLStateNodeConstructor } from 'tldraw'
import { CaptureIdle, CapturePointing } from './CaptureToolStates'

export class CaptureShapeTool extends StateNode {
  static override id = 'capture'
  static override initial = 'idle'

  static override children(): TLStateNodeConstructor[] {
    return [CaptureIdle, CapturePointing]
  }
}
