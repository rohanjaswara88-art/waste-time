import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './animations/gsapSetup'
import './styles/variables.css'
import './styles/global.css'
import './styles/typography.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
