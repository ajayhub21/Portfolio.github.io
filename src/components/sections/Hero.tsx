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

/** Sits on the sea's surface; the WebGL scene behind it supplies the sky, sun or moon and waves. */
export function Hero() {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={`container ${styles.inner}`} data-parallax="0.3" data-parallax-fade>
        <div className={styles.content}>
          <p className={styles.status}>
            <svg className={styles.wave} viewBox="0 0 28 8" aria-hidden="true">
              <path d="M1 5.5c3 0 3-3 6-3s3 3 6 3 3-3 6-3 3 3 6 3" />
            </svg>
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

        <div className={styles.bottom}>
          <dl className={styles.facts}>
            {facts.map((fact) => (
              <div key={fact.label} className={styles.fact}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
          <a href="#about" className={styles.dive}>
            <span className={styles.diveLine} aria-hidden="true" />
            Scroll to dive in
          </a>
        </div>
      </div>
    </section>
  )
}
