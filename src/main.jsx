import { createRoot } from 'react-dom/client'
import { BrowserRouter, MemoryRouter } from 'react-router'
import './styles/base.css'
import './styles/sections.css'
import App from './App.jsx'

// The hosted preview cannot rewrite its address, so it keeps routes in memory.
const Router = __MEMORY_ROUTER__ ? MemoryRouter : BrowserRouter
createRoot(document.getElementById('root')).render(<Router><App /></Router>)
