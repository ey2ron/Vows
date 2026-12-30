import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Showroom } from './Showroom'
import './styles/tailwind.css'
import './styles/style.css'
import './styles/demo.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Showroom />
  </StrictMode>,
)
