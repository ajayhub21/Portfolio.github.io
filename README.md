# Ajay R — Portfolio

Personal portfolio of Ajay R, Frontend Developer (React.js, TypeScript).
Live at **https://ajayhub21.github.io/Portfolio.github.io/**.

## Stack

- React 18 + TypeScript, built with Vite
- CSS Modules on top of a small token-based design system (`src/styles/tokens.css`)
- Geist and Geist Mono, self-hosted through Fontsource
- Vitest + Testing Library, ESLint (typescript-eslint, react-hooks)
- Deployed to GitHub Pages by GitHub Actions on every push to `main`

No router, state library or animation library: the page is a single document with
hash links, local component state and CSS transitions.

## Scripts

```bash
npm install          # install dependencies
npm run dev          # dev server on http://localhost:3000
npm run build        # typecheck + production build into dist/
npm run preview      # serve dist/ at http://localhost:4173/Portfolio.github.io/
npm run lint         # ESLint
npm test             # Vitest (unit + component tests)
npm run images       # regenerate optimized images (needs Python + Pillow)
```

## Project structure

```
src/
  App.tsx                 page composition, Ctrl/⌘+K shortcut
  data/                   all content: profile, experience, projects, skills, credentials
  components/
    layout/               Navbar (with mobile sheet), Footer, ThemeToggle
    sections/             Hero, About, Experience, Projects, Skills, Credentials, OffTheClock, Contact
    projects/             ProjectCard and the explanatory project diagrams
    palette/              Command palette (native <dialog>, combobox pattern)
    assistant/            “Tessa” keyword assistant — panel is lazy-loaded on first open
    ui/                   Button, Icon, SectionHeader, TagList
  hooks/                  useActiveSection, useReveal, useCopy
  lib/                    theme store, assistant matcher, asset paths
  styles/                 tokens.css (design tokens), base.css (reset, layout, a11y helpers)
public/                   resume PDF, optimized WebP images, icons, OG image, robots/sitemap
design/source-images/     original photos (not deployed); input for `npm run images`
scripts/optimize-images.py
```

## Updating content

Edit the files in `src/data/` — components read everything from there.

- **Resume:** replace `public/assets/AjayCV.pdf` (keep the file name).
- **Projects:** `src/data/projects.ts`. Add `links` only when a public URL exists;
  otherwise set `availability` to explain why (e.g. proprietary client work).
- **Certificates:** add a `url` in `src/data/credentials.ts` to show a “View credential” link.
- **Photos:** put originals in `design/source-images/`, list them in
  `scripts/optimize-images.py` and `src/data/life.ts`, then run `npm run images`.

## Design system

| Token group | Values |
| --- | --- |
| Color | Near-black `#0a0a0b` / off-white `#ededec`, neutral greys, one accent (ember `#ff7a45` dark, `#c2410c` light) |
| Type | Geist (UI), Geist Mono (labels, metadata); fluid scale from `--text-xs` to `--text-display` |
| Spacing | 4px base (`--space-1` … `--space-24`), fluid section padding |
| Radius | 4 / 6 / 10 / 14 / 20px — deliberately modest |
| Shadow | Two-layer, small blur radii; borders carry most of the depth |
| Motion | `--ease-out` cubic-bezier(.22,1,.36,1); 150 / 240 / 420 / 700ms; disabled under `prefers-reduced-motion` |
| Breakpoints | 480, 640, 768, 900 (nav), 1024, 1100px; project diagrams use container queries |

Dark is the default; the choice is saved in `localStorage` (`portfolio-theme`) and applied
before first paint by an inline script in `index.html`.

## Deployment

`.github/workflows/deploy.yml` runs `npm ci`, lint, tests and `npm run build`, then publishes
`dist/` to the `gh-pages` branch. Vite's `base` is `/Portfolio.github.io/` for builds and preview.
