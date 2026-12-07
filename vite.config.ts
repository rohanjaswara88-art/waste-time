import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages serves the site from /<repo>/, so only the CI build uses that base
  base: process.env.GITHUB_ACTIONS ? '/waste-time/' : '/',
  plugins: [react()],
  // pre-bundle together so a late-discovered dep can't trigger a re-optimise with a second React copy
  optimizeDeps: { include: ['react', 'react-dom', 'motion/react', 'gsap', 'gsap/ScrollTrigger', 'gsap/SplitText', 'lenis'] },
})
