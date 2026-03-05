# Task – Canvas app (tldraw + PDF)

A canvas-based web app built with **tldraw**, featuring PDF display and annotation, a **pin tool** for attaching shapes, and a **camera (capture) tool** for cropping and exporting regions as images.

## Stack

- **Runtime:** Vite + React 19 + TypeScript (strict)
- **Canvas:** tldraw v4
- **PDF:** pdfjs-dist (worker-based), jspdf (multi-page export)
- **Styling:** Tailwind CSS v4
- **Package manager:** pnpm
- **Code quality:** ESLint, Prettier, lint-staged, Husky (pre-commit)

## Setup

```bash
pnpm install
pnpm dev
```

Open [http://localhost:5173](http://localhost:5173) (or the URL shown in the terminal).

## Scripts

| Command             | Description                     |
|---------------------|---------------------------------|
| `pnpm dev`          | Start dev server                |
| `pnpm build`        | Type-check + production build   |
| `pnpm preview`      | Preview production build       |
| `pnpm lint`         | Run ESLint                      |
| `pnpm format`       | Format with Prettier           |
| `pnpm format:check` | Check formatting (CI)          |

## Features

- **PDF (Task 2)** – “Open PDF” in the top bar opens a modal to pick a file. The PDF is embedded as image shapes on the canvas (one per page), so you can annotate with tldraw tools. Export: current page or selection as PNG, or all pages as a single PDF.
- **Pin tool (Task 3)** – Place a pin on overlapping shapes to attach them; moving one moves the rest (and the pin). Move the pin off the stack to unbind. Shortcut: `P`.
- **Capture tool (Task 4)** – Drag a rectangle on the canvas to crop a region; on release, that region is exported as a PNG and downloaded. Shortcut: `C`.

Pin and Capture replace the default Note and Asset (media) tools in the toolbar and appear in the main bar and overflow menu like the built-in tools.

## Folder structure

```
src/
├── app/                 # App shell, Tldraw wiring, overrides
├── features/
│   ├── pdf/             # PDF open, embed, export (Task 2)
│   ├── pin-tool/        # Pin shape, tool, attachment (Task 3)
│   ├── capture-tool/    # Capture/crop + export image (Task 4)
│   ├── camera-tool/     # Placeholder
│   └── canvas/          # Canvas-related
├── shared/
├── index.css
└── main.tsx
```

Imports use the path alias `@/*` → `src/*`.

## Documentation

Detailed task summary, design choices, and implementation notes: **[docs/TASKS_AND_IMPLEMENTATION.md](docs/TASKS_AND_IMPLEMENTATION.md)**.

## Git hooks

After `git init`, run `pnpm install` once; the `prepare` script configures Husky. Pre-commit runs lint-staged (ESLint --fix and Prettier on staged files).
