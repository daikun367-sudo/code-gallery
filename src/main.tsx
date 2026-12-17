import '@fontsource/m-plus-rounded-1c/800.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import { App } from './App'
import { AuthProvider } from './lib/auth'
import { NotesProvider } from './lib/notes'
import { ErrorBoundary } from './components/ErrorBoundary'
import { FeedbackProvider } from './components/Feedback'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <HashRouter>
        <AuthProvider>
          <NotesProvider>
            <FeedbackProvider>
              <App />
            </FeedbackProvider>
          </NotesProvider>
        </AuthProvider>
      </HashRouter>
    </ErrorBoundary>
  </StrictMode>,
)
