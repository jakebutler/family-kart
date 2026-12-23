import { defineConfig } from 'vite'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'
import { brotliCompress } from 'node:zlib'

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
    {
      name: 'small-downloads',
      // Browsers accept these over HTTPS only: they are for the hosted game.
      // Packed here, as a small server has no processor time to spare.
      async writeBundle({ dir }) {
        const folder = path.join(dir!, 'assets')
        const files = await readdir(folder)
        await Promise.all(
          files
            .filter((name) => /\.(js|css|svg)$/.test(name))
            .map(async (name) => {
              const file = path.join(folder, name)
              const small = await promisify(brotliCompress)(
                await readFile(file),
              )
              await writeFile(file + '.br', small)
            }),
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
