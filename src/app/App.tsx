import { PdfPanelProvider } from '@/features/pdf'
import { AppContent } from './AppContent'

export function App() {
  return (
    <div className="h-screen w-screen">
      <PdfPanelProvider>
        <AppContent />
      </PdfPanelProvider>
    </div>
  )
}
