import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin, type ResolvedConfig } from 'vite'

/**
 * Stamps the service worker with a build id so each deploy gets its own cache.
 * The id is a hash of the built index.html, which names every hashed asset, so
 * it only changes when the app does.
 */
function serviceWorkerBuildId(): Plugin {
  let config: ResolvedConfig
  return {
    name: 'service-worker-build-id',
    apply: 'build',
    configResolved(resolved) {
      config = resolved
    },
    async closeBundle() {
      const outDir = resolve(config.root, config.build.outDir)
      const buildId = createHash('sha1').update(await readFile(resolve(outDir, 'index.html'))).digest('hex').slice(0, 10)
      const file = resolve(outDir, 'sw.js')
      await writeFile(file, (await readFile(file, 'utf8')).replaceAll('__BUILD_ID__', buildId))
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // The site is served from the root (Netlify). Set BASE_PATH only to host under a sub-path, e.g. /app/.
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), serviceWorkerBuildId()],
})
