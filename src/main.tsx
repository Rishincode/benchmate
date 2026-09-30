import '@fontsource-variable/schibsted-grotesk'
import '@fontsource/jetbrains-mono/latin-400.css'
import '@fontsource/jetbrains-mono/latin-500.css'
import '@fontsource/jetbrains-mono/latin-700.css'
import '@fontsource/kalam/latin-400.css'
import '@fontsource/kalam/latin-700.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/components.css'

import { IconContext } from '@phosphor-icons/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App } from './App'
import { ErrorBoundary } from './components/global/ErrorBoundary'
import { ThemeSync } from './components/global/ThemeSync'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      {/* The app can live under a sub-path (e.g. GitHub Pages /benchmate/). */}
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
        <IconContext.Provider value={{ weight: 'bold', mirrored: false }}>
          <ThemeSync />
          <App />
        </IconContext.Provider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
)
