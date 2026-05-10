import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const projectRoot = path.dirname(fileURLToPath(import.meta.url))
const galleryImagesDir = path.resolve(projectRoot, 'public/images')
const galleryVirtualModuleId = 'virtual:gallery-images'
const resolvedGalleryVirtualModuleId = `\0${galleryVirtualModuleId}`
const supportedImageExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif'])

const getGalleryImages = () => {
  if (!existsSync(galleryImagesDir)) return []

  const seenHashes = new Set()

  return readdirSync(galleryImagesDir)
    .filter((fileName) => {
      const filePath = path.join(galleryImagesDir, fileName)
      return statSync(filePath).isFile() && supportedImageExtensions.has(path.extname(fileName).toLowerCase())
    })
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }))
    .filter((fileName) => {
      const hash = createHash('sha256').update(readFileSync(path.join(galleryImagesDir, fileName))).digest('hex')
      if (seenHashes.has(hash)) return false
      seenHashes.add(hash)
      return true
    })
}

const galleryImagesPlugin = () => ({
  name: 'gallery-images',
  resolveId(id) {
    if (id === galleryVirtualModuleId) return resolvedGalleryVirtualModuleId
    return null
  },
  load(id) {
    if (id !== resolvedGalleryVirtualModuleId) return null
    return `export default ${JSON.stringify(getGalleryImages())}`
  },
  configureServer(server) {
    server.watcher.add(galleryImagesDir)
    server.watcher.on('all', (_, changedPath) => {
      if (!changedPath.startsWith(galleryImagesDir)) return

      const galleryModule = server.moduleGraph.getModuleById(resolvedGalleryVirtualModuleId)
      if (galleryModule) server.moduleGraph.invalidateModule(galleryModule)
      server.ws.send({ type: 'full-reload' })
    })
  },
})

export default defineConfig(({ command }) => ({
  plugins: [react(), galleryImagesPlugin()],
  base: command === 'serve' ? '/' : '/Portfolio.github.io/',
  server: {
    port: 3000,
    open: true,
  },
}))
