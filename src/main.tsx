import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './FrontendApp'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)