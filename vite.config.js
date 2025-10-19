import { defineConfig } from 'vite'

const isCodeSandbox = 'SANDBOX_URL' in process.env || 'CODESANDBOX_HOST' in process.env

export default defineConfig({
  root: 'src',                  
  publicDir: '../static',      
  base: process.env.NODE_ENV === 'production'
    ? '/Team-2-Solar-System-Model/' 
    : '/',
  server: {
    host: true,
    open: !isCodeSandbox
  },
  build: {
    outDir: '../dist',           // build goes to root/dist
    emptyOutDir: true,
    sourcemap: true
  }
})