# Ajay R — Portfolio

Personal portfolio of Ajay R, Frontend Developer (React.js, TypeScript).
Live at **https://ajayhub21.github.io/Portfolio.github.io/**.

## Stack

- React 18 + TypeScript, built with Vite
- CSS Modules on top of a small token-based design system (`src/styles/tokens.css`)
- Instrument Sans (one variable family for headings and text), self-hosted through Fontsource
- A 3D sea voyage in Three.js (`src/scene/voyage/`): a boat sails from island to island as you scroll, one island per part of the story. Everything is modelled in code; there are no model files
- Lenis for smooth wheel scrolling (`src/lib/motion.ts`)
- Vitest + Testing Library, ESLint (typescript-eslint, react-hooks)
- Deployed to GitHub Pages by GitHub Actions on every push to `main`

No router or state library: the page is a single document with hash links and local
component state. The 3D scene is a separate download that starts after the words are on screen.
It runs in a web worker, so drawing never holds up scrolling or clicks, and it lowers its sharpness a little only when the
graphics card can't keep up (`scene/voyage/quality.ts`).
Without a GPU a painted sea stays instead. Visitors who prefer reduced motion get one still view per
stop, and Lenis is off.

## Scripts

```bash
npm install          # install dependencies
npm run dev          # dev server on http://localhost:3000
npm run build        # typecheck + production build into dist/
npm run preview      # serve dist/ at http://localhost:4173/Portfolio.github.io/
npm run lint         # ESLint
npm test             # Vitest (unit + component tests)
npm run test:e2e     # Playwright browser tests (desktop + phone) in the installed Edge
npm run images       # regenerate optimized images (needs Python + Pillow)
node scripts/social-image.mjs   # link preview picture, taken from the running preview
```

## Project structure

```
src/
  App.tsx                 page composition, Ctrl/⌘+K shortcut
  data/                   all content: profile, experience, projects, skills, credentials
  components/
    layout/               Navbar (with mobile sheet), Footer, ThemeToggle
    voyage/               VoyageBackground (painted sea + lazy 3D canvas), Step (one stop), Details (full story panel)
    sections/             Hero, About, Experience, Projects, Skills, Credentials, OffTheClock, Contact
    projects/             the explanatory project diagrams
    palette/              Command palette (native <dialog>, combobox pattern)
    assistant/            live portrait of Ajay (his photo, moved by a small WebGL shader; moods in lib/expressions.ts) and his chat; answers load on first open
    ui/                   Button, Icon, TagList
  hooks/                  useActiveSection, useReveal, useCopy
  lib/                    theme store, smooth scroll, assistant matcher, asset paths
  scene/voyage/           route, islands, water, sky, and the camera that ties them together
  styles/                 tokens.css (design tokens), base.css (reset, layout, a11y helpers)
public/                   resume PDF, optimized WebP images, icons, link preview picture, robots/sitemap
design/source-images/     original photos (not deployed); input for `npm run images`
scripts/optimize-images.py
scripts/build-avatar.py   prepares ajay.png for the live portrait in the chat
```

## Updating content

Edit the files in `src/data/` — components read everything from there.

- **Resume:** replace `public/assets/Ajay-R-Frontend-Developer-Resume.pdf` (keep the file name).
- **Projects:** `src/data/projects.ts`. Add `links` only when a public URL exists;
  otherwise set `availability` to explain why (e.g. proprietary client work).
- **Stops of the voyage:** `src/data/voyage.ts` sets the order, the island and the side of the words.
  A new kind of island is one function in `src/scene/voyage/islands.ts`.
- **Chat answers:** `src/data/assistant.ts`. Each topic has keywords, a reply, his reaction (`mood`)
  and follow-up questions. The speech-bubble lines are in `src/data/assistantPersona.ts`.
- **Certificates:** add a `url` in `src/data/credentials.ts` to show a “View credential” link.
- **Photos:** put originals in `design/source-images/`, list them in
  `scripts/optimize-images.py` and `src/data/life.ts`, then run `npm run images`.

## Design system

| Token group | Values |
| --- | --- |
| Color | Sea theme. Dark: night navy `#040a14`, text `#e6eef8`, moonlit aqua accent `#5fe0cf`. Light: sky `#eef6f9`, text `#0a1e30`, deep lagoon teal accent `#0b6e8a`. A soft patch of the page colour keeps words readable over the sea |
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
