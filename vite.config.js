import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `npm run build:single` bundles everything into one index.html (for sharing a preview link)
export default defineConfig(({ mode }) => ({
  // Relative base so the build works under GitHub Pages' /<repo>/ subpath
  base: './',
  plugins: [react(), ...(mode === 'single' ? [viteSingleFile()] : [])],
}))
