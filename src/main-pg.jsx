import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import AppPg from './AppPg.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppPg />
  </StrictMode>,
)
