/// <reference types="vitest/config" />
import { defineConfig, type HtmlTagDescriptor, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/** Latin font files the hero renders with; preloading them avoids a reflow when they swap in. */
const CRITICAL_FONTS = ['fraunces-latin-opsz-normal', 'fraunces-latin-opsz-italic', 'instrument-sans-latin-wght-normal']

function preloadCriticalFonts(): Plugin {
  let base = '/'
  return {
    name: 'preload-critical-fonts',
    apply: 'build',
    configResolved(config) {
      base = config.base
    },
    transformIndexHtml(_html, ctx) {
      if (!ctx.bundle) return []
      const tags: HtmlTagDescriptor[] = []
      for (const file of Object.keys(ctx.bundle)) {
        if (file.endsWith('.woff2') && CRITICAL_FONTS.some((name) => file.includes(`/${name}-`))) {
          tags.push({
            tag: 'link',
            attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: base + file, crossorigin: '' },
            injectTo: 'head',
          })
        }
      }
      return tags
    },
  }
}

// GitHub Pages serves this project site from /Portfolio.github.io/.
// `vite preview` also reports command "serve", so check isPreview to mirror production paths.
export default defineConfig(({ command, isPreview }) => ({
  plugins: [react(), preloadCriticalFonts()],
  base: command === 'serve' && !isPreview ? '/' : '/Portfolio.github.io/',
  server: {
    port: 3000,
  },
  build: {
    target: 'es2022',
    cssMinify: true,
    assetsInlineLimit: 2048,
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
  },
}))
