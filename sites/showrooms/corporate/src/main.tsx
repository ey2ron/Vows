import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Showroom } from './Showroom'
import './styles/tailwind.css'
import './styles/venue.css'
import './styles/guest.css'
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Showroom />
  </StrictMode>,
)
