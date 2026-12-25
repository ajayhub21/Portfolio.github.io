import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { lifePhotos } from './life'
import { navItems } from './navigation'
import { profile, socials } from './profile'
import { projects } from './projects'

const publicFile = (url: string) => resolve(import.meta.dirname, '../../public', url.replace(import.meta.env.BASE_URL, ''))

describe('portfolio content', () => {
  it('references assets that exist in /public', () => {
    const files = [profile.resumeUrl, profile.portrait.small, profile.portrait.large, ...lifePhotos.map((p) => p.src)]
    for (const file of files) expect(existsSync(publicFile(file)), file).toBe(true)
  })

  it('gives every photo descriptive alt text', () => {
    for (const photo of lifePhotos) expect(photo.alt.length).toBeGreaterThan(10)
  })

  it('only links to https URLs', () => {
    const urls = [...socials.map((s) => s.href), ...projects.flatMap((p) => p.links.map((l) => l.href))]
    for (const url of urls) expect(url).toMatch(/^https:\/\//)
  })

  it('explains why a project has no public link', () => {
    for (const project of projects) {
      if (project.links.length === 0 && project.context.startsWith('Enterprise')) {
        expect(project.availability, project.id).toBeTruthy()
      }
    }
  })

  it('keeps each project’s one-liner short', () => {
    for (const project of projects) expect(project.tagline.split(' ').length, project.id).toBeLessThanOrEqual(8)
  })

  it('uses unique section ids', () => {
    const ids = navItems.map((n) => n.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
