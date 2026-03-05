/**
 * Pin shape type and schema extension for tldraw.
 * Pin stores attachedShapeIds so that when one attached shape moves, the others move too.
 */

import type { TLShape } from 'tldraw'
import { T } from 'tldraw'

export const PIN_SHAPE_TYPE = 'pin' as const

declare module 'tldraw' {
  export interface TLGlobalShapePropsMap {
    pin: { w: number; h: number; attachedShapeIds: string[] }
  }
}

export type TLPinShape = TLShape<typeof PIN_SHAPE_TYPE>

export const pinShapeProps = {
  w: T.number,
  h: T.number,
  attachedShapeIds: T.arrayOf(T.string),
}
