import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base relativo: funciona na raiz da Vercel e em qualquer subcaminho.
export default defineConfig({
  base: './',
  plugins: [react()],
})
