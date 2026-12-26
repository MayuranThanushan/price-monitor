import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Writes the list of built files into sw.js, so the installed app opens every page offline.
function offlineFiles() {
  let dir = '', files: string[] = []
  return {
    name: 'offline-files', apply: 'build' as const,
    configResolved(c: { root: string; build: { outDir: string } }) { dir = join(c.root, c.build.outDir) },
    generateBundle(_o: unknown, bundle: Record<string, unknown>) { files = Object.keys(bundle).filter(f => /\.(js|css)$/.test(f) || /montserrat-latin-wght-normal.*woff2$/.test(f)).sort().map(f => `/${f}`) },
    closeBundle() {
      const path = join(dir, 'sw.js'), text = readFileSync(path, 'utf8'), version = createHash('sha256').update(files.join()).digest('hex').slice(0, 10)
      writeFileSync(path, text.replace('/*files*/', files.map(f => JSON.stringify(f)).join(', ')).replace('/*version*/', version))
    }
  }
}

export default defineConfig({ plugins: [react(), offlineFiles()] })
