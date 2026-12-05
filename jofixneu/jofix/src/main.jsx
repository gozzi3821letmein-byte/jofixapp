import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './index.css'
createRoot(document.getElementById('root')).render(<App />)

if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))

// iPhone-App (Home-Bildschirm): echte Bildschirmhöhe setzen, damit unten kein weißer Streifen bleibt
if (window.navigator.standalone) {
  const fit = () => {
    const h = window.innerHeight > window.innerWidth ? Math.max(window.innerHeight, window.screen.height) : window.innerHeight
    document.documentElement.style.setProperty('--app-h', h + 'px')
  }
  fit()
  window.addEventListener('resize', fit)
  window.addEventListener('orientationchange', () => setTimeout(fit, 300))
}
