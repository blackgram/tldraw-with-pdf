import { useMemo } from 'react'
import {
  ArrowDownToolbarItem,
  ArrowLeftToolbarItem,
  ArrowRightToolbarItem,
  ArrowToolbarItem,
  ArrowUpToolbarItem,
  CheckBoxToolbarItem,
  CloudToolbarItem,
  DefaultToolbar,
  DiamondToolbarItem,
  DrawToolbarItem,
  EllipseToolbarItem,
  EraserToolbarItem,
  FrameToolbarItem,
  HandToolbarItem,
  HeartToolbarItem,
  HexagonToolbarItem,
  HighlightToolbarItem,
  LaserToolbarItem,
  LineToolbarItem,
  OvalToolbarItem,
  RectangleToolbarItem,
  RhombusToolbarItem,
  SelectToolbarItem,
  StarToolbarItem,
  TextToolbarItem,
  Tldraw,
  ToolbarItem,
  TriangleToolbarItem,
  XBoxToolbarItem,
} from 'tldraw'
import { CaptureOverlay, CaptureShapeTool, CaptureToolIcon } from '@/features/capture-tool'
import { PdfPanelOverlay, PdfTopPanel, usePdfPanel } from '@/features/pdf'
import { PinAttachmentEffect, PinShapeTool, PinShapeUtil, PinToolIcon } from '@/features/pin-tool'
import type { TLComponents, TLUiOverrides } from 'tldraw'
import 'tldraw/tldraw.css'

function InFrontOfTheCanvas() {
  return (
    <>
      <PdfPanelOverlay />
      <PinAttachmentEffect />
      <CaptureOverlay />
    </>
  )
}

/** Toolbar with Pin and Capture in place of Note and Asset (media). */
function ToolbarWithPinAndCapture() {
  return (
    <DefaultToolbar>
      <>
        <SelectToolbarItem />
        <HandToolbarItem />
        <DrawToolbarItem />
        <EraserToolbarItem />
        <ArrowToolbarItem />
        <TextToolbarItem />
        <ToolbarItem tool="pin" />
        <ToolbarItem tool="capture" />
        <RectangleToolbarItem />
        <EllipseToolbarItem />
        <TriangleToolbarItem />
        <DiamondToolbarItem />
        <HexagonToolbarItem />
        <OvalToolbarItem />
        <RhombusToolbarItem />
        <StarToolbarItem />
        <CloudToolbarItem />
        <HeartToolbarItem />
        <XBoxToolbarItem />
        <CheckBoxToolbarItem />
        <ArrowLeftToolbarItem />
        <ArrowUpToolbarItem />
        <ArrowDownToolbarItem />
        <ArrowRightToolbarItem />
        <LineToolbarItem />
        <HighlightToolbarItem />
        <LaserToolbarItem />
        <FrameToolbarItem />
      </>
    </DefaultToolbar>
  )
}

const components: TLComponents = {
  TopPanel: PdfTopPanel,
  Toolbar: ToolbarWithPinAndCapture,
  InFrontOfTheCanvas,
}

const overrides: TLUiOverrides = {
  tools(editor, tools) {
    return {
      ...tools,
      pin: {
        id: 'pin',
        label: 'tool.pin' as any,
        icon: <PinToolIcon /> as any,
        kbd: 'p',
        onSelect(_source) {
          editor.setCurrentTool('pin')
        },
      },
      capture: {
        id: 'capture',
        label: 'tool.capture' as any,
        icon: <CaptureToolIcon /> as any,
        kbd: 'c',
        onSelect(_source) {
          editor.setCurrentTool('capture')
        },
      },
    }
  },
  translations: {
    'tool.pin': 'Pin',
    'tool.capture': 'Capture',
  } as any,
}

export function AppContent() {
  usePdfPanel()
  const memoizedComponents = useMemo(() => components, [])
  const memoizedOverrides = useMemo(() => overrides, [])
  const memoizedShapeUtils = useMemo(() => [PinShapeUtil], [])
  const memoizedTools = useMemo(() => [PinShapeTool, CaptureShapeTool], [])

  return (
    <div className="relative h-full w-full">
      <Tldraw
        components={memoizedComponents}
        overrides={memoizedOverrides}
        shapeUtils={memoizedShapeUtils}
        tools={memoizedTools}
      />
    </div>
  )
}
