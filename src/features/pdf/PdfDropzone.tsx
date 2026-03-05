import { useCallback, useState } from 'react'

const PDF_MIME = 'application/pdf'

type PdfDropzoneProps = {
  onFileSelect: (file: File) => void
}

export function PdfDropzone({ onFileSelect }: PdfDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFile = useCallback(
    (file: File | null) => {
      setError(null)
      if (!file) return
      if (file.type !== PDF_MIME) {
        setError('Please select a PDF file.')
        return
      }
      onFileSelect(file)
    },
    [onFileSelect]
  )

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      const file = e.dataTransfer.files[0]
      handleFile(file ?? null)
    },
    [handleFile]
  )

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }, [])

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }, [])

  const onInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      handleFile(file ?? null)
      e.target.value = ''
    },
    [handleFile]
  )

  return (
    <div className="flex flex-col items-center justify-center gap-4 p-6">
      <label
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            document.getElementById('pdf-file-input')?.click()
          }
        }}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        className={`
          flex min-h-[160px] w-full max-w-sm cursor-pointer flex-col items-center justify-center
          rounded-xl border-2 border-dashed transition-colors
          ${isDragging ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/30' : 'border-slate-300 dark:border-slate-600'}
          hover:border-slate-400 hover:bg-slate-50 dark:hover:border-slate-500 dark:hover:bg-slate-800/50
        `}
      >
        <input
          id="pdf-file-input"
          type="file"
          accept={PDF_MIME}
          onChange={onInputChange}
          className="sr-only"
          aria-label="Select PDF file"
        />
        <span className="text-3xl opacity-60" aria-hidden>
          📄
        </span>
        <p className="mt-2 text-center text-sm font-medium text-slate-700 dark:text-slate-300">
          {isDragging ? 'Drop PDF here' : 'Drop a PDF or click to browse'}
        </p>
      </label>
      {error && (
        <p className="text-sm text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
