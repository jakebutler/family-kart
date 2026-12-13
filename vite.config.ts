import { defineConfig } from 'vite'
import path from 'node:path'

export default defineConfig({
  root: 'apps',
  plugins: [
    {
      name: 'joinstick-explicit-origin',
      enforce: 'pre',
      // Both clients always use the current origin. Avoid Vite treating the
      // SDK's fallback directory URL as a request to bundle the Node server.
      transform(code, id) {
        if (/joinstick\/public\/(host|client)\.js$/.test(id))
          return code.replace(
            "new URL('..', import.meta.url).href",
            'location.origin',
          )
      },
    },
  ],
  build: {
    outDir: '../dist/public',
    emptyOutDir: true,
    target: 'safari15.4',
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      input: {
        host: path.resolve('apps/host/index.html'),
        pad: path.resolve('apps/pad/index.html'),
        studio: path.resolve('apps/studio/index.html'),
      },
    },
  },
})
