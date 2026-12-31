import { StrictMode } from 'react'
import { hydrateRoot } from 'react-dom/client'
import '@fontsource-variable/dm-sans/standard.css'
import '@fontsource/dm-mono/latin-500.css'
import '@fontsource/dm-mono/latin-400.css'
import './styles/index.css'
import App from './App.jsx'

const page = JSON.parse(document.getElementById('page').textContent)
hydrateRoot(
  document.getElementById('root'),
  <StrictMode>
    <App page={page} />
  </StrictMode>,
)
