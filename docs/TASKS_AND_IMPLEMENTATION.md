# Task Summary & Implementation Documentation

This document summarises the four tasks, the choices made, and how each was achieved in this repository.

---

## Task 1: Repository Setup

**Goal:** Establish a new repository where setup decisions (package management, code formatting, folder structure) affect daily work from day one.

### Choices Made

| Area | Choice | Rationale |
|------|--------|-----------|
| **Build & runtime** | **Vite** + **React 19** + **TypeScript** (strict) | Vite gives fast HMR and simple config; React 19 and strict TS keep the codebase modern and type-safe. |
| **Package manager** | **pnpm** | Fast installs, strict dependency resolution, and a single `node_modules` layout reduce drift and install time. |
| **Code formatting** | **Prettier** (semi: false, singleQuote, tabWidth: 2) + **ESLint** (with eslint-config-prettier) | Consistent style and fewer formatting debates; Prettier handles style so ESLint can focus on logic and patterns. |
| **Quality gates** | **lint-staged** + **Husky** (pre-commit) | Only staged files are linted and formatted on commit, so main stays clean without blocking every save. |
| **Styling** | **Tailwind CSS v4** via **@tailwindcss/vite** | Utility-first CSS with minimal config and good tree-shaking; fits component-based UI and tldraw theming. |
| **Folder structure** | **Feature-based** under `src/` | Code is grouped by feature (`pdf`, `pin-tool`, `capture-tool`) plus `app/` and `shared/` so ownership and discovery are clear. |

### Folder Structure

```
src/
├── app/                    # App shell, routing, global composition
│   ├── App.tsx
│   └── AppContent.tsx      # Tldraw + components + overrides
├── features/
│   ├── pdf/                # PDF open, embed, export
│   ├── pin-tool/           # Pin shape + tool + attachment behaviour
│   ├── capture-tool/       # Capture/crop + export as image
│   ├── camera-tool/        # Placeholder / future camera-related code
│   └── canvas/             # Canvas-related shared bits
├── shared/                 # Cross-feature utilities (if needed)
├── index.css
└── main.tsx
```

### How It Was Achieved

- **package.json:** pnpm scripts for `dev`, `build`, `lint`, `format`, `format:check`, and `prepare` (Husky). `lint-staged` runs ESLint and Prettier on staged `.ts`, `.tsx`, `.css`, `.json`.
- **Vite:** `vite.config.ts` uses React and Tailwind plugins and path alias `@` → `src/`.
- **TypeScript:** Strict mode and path alias in `tsconfig` for `@/*`.
- **Prettier/ESLint:** `.prettierrc`, `.prettierignore`, and `eslint.config.js` with Prettier integration so formatting is automated and consistent.

---

## Task 2: Display a PDF

**Goal:** Display a PDF so it forms the first and ongoing impression of the app; all user interactions sit on top of it. Demonstrate tradeoffs and performance considerations.

### Choices Made

| Area | Choice | Rationale |
|------|--------|-----------|
| **Rendering** | **pdfjs-dist** (Mozilla PDF.js) with a **worker** | Industry-standard, worker keeps main thread free for UI; we control rendering and memory. |
| **Integration model** | **PDF as tldraw image shapes** (one image shape per page) | Lets users draw, annotate, and select on top of each page; export can include annotations; no custom canvas layer. |
| **UX flow** | **“Open PDF” in top bar → modal (dropzone + picker) → embed** | Clear entry point; modal avoids z-index/stacking issues (rendered via portal). |
| **Asset format** | **Data URLs** (not blob URLs) for image assets | tldraw’s asset validation accepts `data:` URLs; avoids blob lifecycle and CORS. |
| **Export** | **Per-page PNG** or **all pages as one PDF** (jspdf) | Familiar formats; single PDF for “export all” keeps one file per document. |
| **Zoom on open** | **100%** (no auto zoom-to-fit) | Predictable first view; user can zoom as needed. |

### Tradeoffs & Optimisations

- **Background layer vs shapes:** An initial “PDF as background” approach was dropped because it didn’t play well with tldraw’s coordinate system and made “annotate on PDF” and “export with annotations” harder. Embedding each page as an image shape simplified both.
- **Performance:** Worker keeps parsing off the main thread. Pages are rendered to off-screen canvas and turned into PNG data URLs once per page on embed; no continuous re-render of the PDF.
- **Modal:** The open-PDF UI is rendered with `createPortal(..., document.body)` so it stays above tldraw’s UI and is reliably clickable.
- **Export:** Uses tldraw’s `editor.toImage()` with bounds (and optional shape IDs) so the output is exactly the chosen region or page, including overlays.

### How It Was Achieved

- **pdfWorker.ts:** Sets `GlobalWorkerOptions.workerSrc` to the worker in `public/`.
- **PdfPanelContext:** Holds “pending PDF file” and `pdfPageShapeIds` for the current document; used by embed and export.
- **PdfPanelOverlay:** Centered modal (portaled) with `PdfDropzone`; on file select, triggers embed.
- **PdfEmbedEffect:** Loads PDF with pdfjs, renders each page to canvas → PNG data URL, creates tldraw image assets and shapes, sets camera zoom to 1 (100%).
- **PdfTopPanel:** “Open PDF” and “Export PDF” in the top bar; export dropdown (portaled) for “Current page / selection” vs “All pages”; “All pages” uses jspdf to build one multi-page PDF from page images.
- **PdfViewer:** Used inside the modal for preview only; main experience is the embedded shapes on the canvas.

---

## Task 3: Pin Tool

**Goal:** A pin tool that creates a shape that looks like a pin and “attaches” overlapping shapes so that moving one moves the others. Show deep integration with the tldraw Editor API and use of current features.

### Choices Made

| Area | Choice | Rationale |
|------|--------|-----------|
| **Shape** | **Custom shape type `pin`** (BaseBoxShapeUtil) with `attachedShapeIds` | Pin is a first-class shape; attachment is stored on the shape so it survives reload and is inspectable. |
| **Tool** | **Custom StateNode tool** (Idle → Pointing) | Same pattern as frame/geo: click to place one pin, then optional return to select. |
| **Attachment logic** | **Store listener** (PinAttachmentEffect) reacting to shape position changes | Decoupled from tool state; works for any move (drag, undo, etc.). |
| **Sync behaviour** | **Move “other” attached shapes + the pin** by the same delta | One drag moves the whole group; pin stays visually on top (effect for 1 or many attached). |
| **Recompute on pin drag** | **Update `attachedShapeIds` from shapes under pin center** when the user moves the pin | Moving the pin off the stack unbinds; no extra UI. |
| **Feedback prevention** | **updatedByUs** + **syncedPinIdsThisBatch** + **isApplyingPinSync** | Avoids loops and double-moves when our own updates are applied. |
| **Toolbar** | **Pin (and Capture) replace Note and Asset** in default toolbar; use **ToolbarItem** | Pin and Capture appear in the main strip and overflow menu with correct selection state. |

### How It Was Achieved

- **pinTypes.ts:** Declares `pin` in the shape map and props `w`, `h`, `attachedShapeIds: string[]`.
- **PinShapeUtil.tsx:** Renders the pin SVG (custom red/gray pin graphic), rectangle geometry, indicator; `canBind()` false.
- **PinToolStates.ts:** Idle (cursor, transition to Pointing on pointer down); Pointing creates the pin at pointer origin, then uses `getShapesAtPoint` at pin center to set `attachedShapeIds` (exclude pin and other pins).
- **PinShapeTool.ts:** Registers the tool with Idle and Pointing as children.
- **PinAttachmentEffect.tsx:** Subscribes to store with `source: 'user'`, `scope: 'document'`. On shape position change: if the shape is in a pin’s `attachedShapeIds`, applies the same (x,y) delta to the other attached shapes and the pin via `editor.updateShapes()`. On pin position change (and not from our sync), recomputes shapes under pin center and updates `attachedShapeIds`. Uses `updatedByUs` and `syncedPinIdsThisBatch` so our updates don’t retrigger logic or recompute the pin’s attachment incorrectly.
- **UI:** Tools overrides add `pin` (and `capture`) with id, label, icon (PinToolIcon), kbd `p`, and `onSelect`; custom toolbar uses `ToolbarItem tool="pin"` (and capture) in place of Note and Asset so they behave like default tools (selection highlight, main bar, overflow).
- **Icons:** PinToolIcon and PinShapeUtil use the same custom pin SVG for toolbar and canvas.

---

## Task 4: Camera (Capture) Tool

**Goal:** Let the user crop part of the canvas and get that part back as an image in a familiar, universal format. Integrate different APIs for a seamless experience.

### Choices Made

| Area | Choice | Rationale |
|------|--------|-----------|
| **Tool behaviour** | **No persistent shape** | Tool only defines a rectangle and exports; no shape to manage or delete. |
| **Interaction** | **Drag to draw rect → on release, export and download PNG** | Matches “crop” mental model; immediate download keeps flow simple. |
| **Preview** | **Reuse instance-state `brush`** + **CaptureOverlay** (SVG rect in page space) | Same brush pattern as select tool; overlay only when tool is capture and in pointing state. |
| **Export** | **editor.toImage() with bounds** (via exportAs) | One API for “this region as image”; includes all content in the rect. |
| **Scope** | **All current-page shapes** with **bounds** | Bounds crop the output; no need to filter shapes by intersection for a simple, consistent result. |
| **Toolbar** | **Capture replaces Asset**; **ToolbarItem** for selection state | Same integration as pin: in default toolbar order, correct selected state in bar and overflow. |

### How It Was Achieved

- **CaptureToolStates.ts:** Idle (cross cursor, clear brush on enter/exit); Pointing updates `brush` from origin to current page point on pointer move; on pointer up builds `Box.FromPoints(origin, current)`, clears brush, and if size ≥ 8px calls `exportAs(editor, ids, { format: 'png', name, bounds })` then switches back to select (or stays on capture if tool locked).
- **CaptureShapeTool.ts:** StateNode with Idle and Pointing as children.
- **CaptureOverlay.tsx:** When current tool is `capture` and path is `capture.pointing`, reads `editor.getInstanceState().brush` and draws an SVG rect in page coordinates (same as canvas) for the selection rectangle.
- **CaptureToolIcon.tsx:** Camera SVG for the toolbar.
- **AppContent:** Registers the capture tool in overrides (id, label, icon, kbd `c`, onSelect); custom toolbar uses `ToolbarItem tool="capture"` in place of Asset; `tools` array includes `CaptureShapeTool`.
- **Export:** Uses existing tldraw `exportAs` and `editor.toImage()` so the cropped region is exported as a single PNG and downloaded with a timestamped name.

---

## Summary Table

| Task | Main deliverables | Key tech / APIs |
|------|-------------------|------------------|
| **1. Repo** | pnpm, Vite, React 19, TS strict, Prettier, ESLint, Husky + lint-staged, Tailwind, feature-based `src/` | Vite, path alias `@`, pre-commit hooks |
| **2. PDF** | Open PDF (modal + dropzone), embed as image shapes, export current page or all pages (single PDF) | pdfjs-dist + worker, data URLs, jspdf, createPortal, editor.toImage |
| **3. Pin** | Pin shape + tool, attach 1+ shapes, move together; unbind by moving pin off | BaseBoxShapeUtil, StateNode tool, store.listen, updateShapes, getShapesAtPoint, ToolbarItem |
| **4. Capture** | Drag rect → export cropped region as PNG | StateNode tool, instance brush, CaptureOverlay, exportAs with bounds |

This document reflects the implementation as of the current codebase and can be updated as the project evolves.
