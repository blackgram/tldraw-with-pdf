/**
 * Renders the capture selection rectangle when the capture tool is in pointing state.
 * Uses the same brush instance state; drawn in page coordinates so it matches the canvas transform.
 */
import { Box, useEditor, useValue } from 'tldraw'

export function CaptureOverlay() {
  const editor = useEditor()

  const brush = useValue(
    'capture brush',
    () => {
      if (editor.getCurrentToolId() !== 'capture') return null
      if (!editor.getPath().startsWith('capture.pointing')) return null
      return editor.getInstanceState().brush
    },
    [editor]
  )

  if (!brush || brush.w <= 0 || brush.h <= 0) return null

  const box = new Box(brush.x, brush.y, brush.w, brush.h)

  return (
    <svg className="tl-overlays__item tl-capture-overlay" aria-hidden="true" style={{ overflow: 'visible' }}>
      <rect
        x={box.x}
        y={box.y}
        width={box.width}
        height={box.height}
        className="tl-capture-rect"
        style={{
          fill: 'rgba(59, 130, 246, 0.15)',
          stroke: 'var(--color-selected)',
          strokeWidth: 2,
          pointerEvents: 'none',
        }}
      />
    </svg>
  )
}
