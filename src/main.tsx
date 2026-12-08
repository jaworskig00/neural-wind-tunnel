import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { App } from './app/App'
import { DesktopOnlyGate } from './desktopGate/DesktopOnlyGate'
import './index.css'

const container = document.getElementById('root')
if (!container) {
  throw new Error('Root container #root is missing from index.html')
}

createRoot(container).render(
  <StrictMode>
    <DesktopOnlyGate
      appName="Neural Wind Tunnel"
      pitch="A neural surrogate predicts the flow around an aerofoil in under a millisecond, and the GPU draws it as hundreds of thousands of particles."
      reason="That particle field wants a desktop GPU, and the controls need room beside the 3D view."
      repoUrl="https://github.com/jaworskig00/neural-wind-tunnel"
      previewAlt="Neural Wind Tunnel on a desktop: a NACA 4412 aerofoil in a stream of particles, with the pressure chart and control panel beside it."
    >
      <App />
    </DesktopOnlyGate>
  </StrictMode>,
)
