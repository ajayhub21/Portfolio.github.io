import type { CSSProperties } from 'react'
import { profile } from '../../data/profile'
import { revealDelay } from '../../lib/style'
import { Icon } from '../ui/Icon'
import { SectionHeader } from '../ui/SectionHeader'
import { SplitText } from '../ui/SplitText'
import styles from './About.module.css'

const focusAreas = [
  {
    title: 'Enterprise applications',
    body: 'Four years shipping React apps that operations teams rely on every shift.',
  },
  {
    title: 'Component architecture',
    body: 'Small, typed, composable building blocks that keep large codebases consistent.',
  },
  {
    title: 'Micro-frontends',
    body: 'Independent modules behind one coherent experience — including consolidating legacy apps.',
  },
  {
    title: 'Scalable React',
    body: 'Predictable state with Redux Toolkit and RTK Query, and clear module boundaries.',
  },
  {
    title: 'Problem-solving',
    body: 'Reverse-engineering undocumented business rules and turning them into clean code.',
  },
  {
    title: 'Performance & maintainability',
    body: 'Memoization, lazy loading and tests so the next change is as safe as the first.',
  },
]

export function About() {
  return (
    <section id="about" className="section" aria-labelledby="about-title">
      <div className="container">
        <SectionHeader
          id="about-title"
          title={
            <>
              Frontend engineering for products{' '}
              <span className="muted">people use to get real work done.</span>
            </>
          }
        />

        <div className={styles.layout}>
          <div className={styles.story}>
            <figure className={styles.porthole} data-fade>
              <div className={styles.portholeRing}>
                <img
                  src={profile.portrait.small}
                  srcSet={`${profile.portrait.small} 400w, ${profile.portrait.large} 720w`}
                  sizes="160px"
                  width={400}
                  height={400}
                  alt={`Portrait of ${profile.fullName}`}
                  loading="lazy"
                  decoding="async"
                  className={styles.portrait}
                />
              </div>
              <figcaption className={styles.caption}>
                <strong>{profile.fullName}</strong>
                <span>{profile.role}</span>
                <span className={styles.captionMeta}>
                  <Icon name="mapPin" size={14} />
                  {profile.location} · {profile.relocation}
                </span>
              </figcaption>
            </figure>
            <p className={styles.lede} data-split style={{ '--step': '24ms' } as CSSProperties}>
              <SplitText>
                I&rsquo;m a Frontend Developer at Tata Consultancy Services in Chennai, where I&rsquo;ve spent the last
                four years building enterprise web applications for airline ground operations.
              </SplitText>
            </p>
            <p data-fade style={revealDelay(1)}>
              Most of my work sits where product complexity meets UI: turning sprawling legacy workflows into a single
              micro-frontend experience, designing reusable components other teams build on, and wiring real-time
              updates with SignalR and Azure Web PubSub so screens reflect what&rsquo;s happening on the ground.
            </p>
            <p data-fade style={revealDelay(2)}>
              I care about the parts users never see — clear component boundaries, typed data flow, render
              performance and test coverage — because they decide how fast a product can keep changing.
            </p>
          </div>

          <ul className={styles.focus} aria-label="Focus areas">
            {focusAreas.map((area, i) => (
              <li key={area.title} className={styles.focusItem} data-fade style={revealDelay(i % 2)}>
                <h3 className={styles.focusTitle}>{area.title}</h3>
                <p className={styles.focusBody}>{area.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
