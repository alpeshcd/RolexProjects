import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { exitFromFrame } from './lib/casinoSession'
import './styles.css'

if (!exitFromFrame()) {
    createRoot(document.getElementById('root')!).render(
        <StrictMode>
            <App />
        </StrictMode>,
    )
}
