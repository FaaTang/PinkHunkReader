import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { initPlatformChrome } from './utils/platform'
import { initBackendLanguage } from './i18n/backend'

// Runs sync platform class before the first await, then refine via Wails.
void initPlatformChrome()
// Keep backend-generated messages (update/proxy status) in the selected language.
initBackendLanguage()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
