import { StateNode, type TLStateNodeConstructor } from 'tldraw'
import { PinIdle, PinPointing } from './PinToolStates'

export class PinShapeTool extends StateNode {
  static override id = 'pin'
  static override initial = 'idle'
  static override children(): TLStateNodeConstructor[] {
    return [PinIdle, PinPointing]
  }
  override shapeType = 'pin'
}
