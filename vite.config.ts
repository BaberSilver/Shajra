import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin, type ResolvedConfig } from 'vite'

/** Stamps the service worker with a build id so each deploy gets its own cache. */
function serviceWorkerBuildId(): Plugin {
  let config: ResolvedConfig
  return {
    name: 'service-worker-build-id',
    apply: 'build',
    configResolved(resolved) {
      config = resolved
    },
    async closeBundle() {
      const file = resolve(config.root, config.build.outDir, 'sw.js')
      const source = await readFile(file, 'utf8')
      await writeFile(file, source.replaceAll('__BUILD_ID__', Date.now().toString(36)))
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // Served from a sub-path on GitHub Pages (e.g. /Shajra/); the deploy workflow sets BASE_PATH.
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), serviceWorkerBuildId()],
})
