import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import { TanStackRouterVite } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { nodePolyfills } from 'vite-plugin-node-polyfills'

const appRoot = dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [
    TanStackRouterVite({
      routesDirectory: resolve(appRoot, 'src/routes'),
      generatedRouteTree: resolve(appRoot, 'src/routeTree.gen.ts'),
    }),
    react(),
    tailwindcss(),
    nodePolyfills(),
  ],
  server: {
    port: 4500,
  },
})
