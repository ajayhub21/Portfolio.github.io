import { useCallback, useEffect, useState } from 'react'
import { AssistantLauncher } from './components/assistant/AssistantLauncher'
import { Footer } from './components/layout/Footer'
import { Navbar } from './components/layout/Navbar'
import { CommandPalette } from './components/palette/CommandPalette'
import { About } from './components/sections/About'
import { Contact } from './components/sections/Contact'
import { Credentials } from './components/sections/Credentials'
import { Experience } from './components/sections/Experience'
import { Hero } from './components/sections/Hero'
import { OffTheClock } from './components/sections/OffTheClock'
import { Projects } from './components/sections/Projects'
import { Skills } from './components/sections/Skills'
import { Optional } from './components/ui/Optional'
import { VoyageBackground } from './components/voyage/VoyageBackground'
import { useReveal } from './hooks/useReveal'
import { initMotion } from './lib/motion'

export default function App() {
  const [paletteOpen, setPaletteOpen] = useState(false)
  const openPalette = useCallback(() => setPaletteOpen(true), [])
  const closePalette = useCallback(() => setPaletteOpen(false), [])

  useReveal()
  useEffect(() => initMotion(), [])

  // Ctrl/⌘ + K toggles the command menu from anywhere.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((open) => !open)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <div id="top" />
      <Optional>
        <VoyageBackground />
      </Optional>
      <Navbar onOpenPalette={openPalette} />
      <main id="main" tabIndex={-1}>
        <Hero />
        <About />
        <Experience />
        <Projects />
        <Skills />
        <Credentials />
        <OffTheClock />
        <Contact />
      </main>
      <Footer />
      <CommandPalette open={paletteOpen} onClose={closePalette} />
      <Optional>
        <AssistantLauncher />
      </Optional>
    </>
  )
}
