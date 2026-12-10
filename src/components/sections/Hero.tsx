import { profile, professionalSocials } from '../../data/profile'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import styles from './Hero.module.css'

const facts = [
  { label: 'Role', value: profile.role },
  { label: 'Experience', value: profile.experience },
  { label: 'Based in', value: profile.location },
  { label: 'Focus', value: 'React · TypeScript' },
]

export function Hero() {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.backdrop} aria-hidden="true" />

      <div className={`container ${styles.grid}`}>
        <div className={styles.content}>
          <p className={styles.status}>
            <span className={styles.dot} aria-hidden="true" />
            <span>
              {profile.role} at{' '}
              <span translate="no" className={styles.companyFull}>
                {profile.company}
              </span>
              <abbr translate="no" title={profile.company} className={styles.companyShort}>
                {profile.companyShort}
              </abbr>
            </span>
          </p>

          <h1 id="hero-title" className={styles.title}>
            Building scalable digital experiences <span className={styles.titleMuted}>through thoughtful engineering.</span>
          </h1>

          <p className={styles.intro}>{profile.intro}</p>

          <div className={styles.ctas}>
            <Button href="#projects" size="lg">
              View Projects
              <Icon name="arrowRight" size={18} />
            </Button>
            <Button href={profile.resumeUrl} download={profile.resumeFileName} variant="secondary" size="lg">
              <Icon name="download" size={18} />
              Download Resume
            </Button>
            <div className={styles.socials}>
              {professionalSocials.map((s) => (
                <a
                  key={s.id}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.social}
                  aria-label={`${s.label} profile (opens in a new tab)`}
                >
                  <Icon name={s.id} size={18} />
                </a>
              ))}
            </div>
          </div>
        </div>

        <figure className={styles.portrait}>
          <div className={styles.portraitFrame}>
            <img
              src={profile.portrait.large}
              srcSet={`${profile.portrait.small} 400w, ${profile.portrait.large} 720w`}
              sizes="(min-width: 1024px) 440px, (min-width: 640px) 60vw, 88vw"
              width={720}
              height={720}
              alt={`Portrait of ${profile.fullName}`}
              fetchPriority="high"
              decoding="async"
              className={styles.portraitImage}
            />
          </div>
          <figcaption className={styles.caption}>
            <span>
              <strong>{profile.fullName}</strong>
              <span className={styles.captionRole}>{profile.role}</span>
            </span>
            <span className={styles.captionMeta}>
              <Icon name="mapPin" size={14} />
              {profile.relocation}
            </span>
          </figcaption>
        </figure>

        <dl className={styles.facts}>
          {facts.map((fact) => (
            <div key={fact.label} className={styles.fact}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
