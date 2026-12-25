import { profile, professionalSocials } from '../../data/profile'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { SplitText } from '../ui/SplitText'
import { Step } from '../voyage/Step'
import styles from './sections.module.css'

export function Hero() {
  return (
    <Step stop="top" labelledBy="hero-title">
      <h1 id="hero-title" className={styles.display} data-split-load>
        <span className={styles.row}>
          <SplitText>Hi, I&rsquo;m Ajay.</SplitText>
        </span>{' '}
        <span className={`${styles.row} muted`}>
          <SplitText>I build React apps.</SplitText>
        </span>
      </h1>
      <p className={styles.line}>
        {profile.role} at <abbr title={profile.company}>{profile.companyShort}</abbr>, Chennai
      </p>
      <div className={styles.actions}>
        <Button href="#projects" size="lg">
          View Projects
        </Button>
        <Button href={profile.resumeUrl} download={profile.resumeFileName} variant="secondary" size="lg">
          <Icon name="download" size={18} />
          Resume
        </Button>
      </div>
      <ul className={styles.socials} aria-label="Profiles">
        {professionalSocials.map((s) => (
          <li key={s.id}>
            <a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={`${s.label} (opens in a new tab)`}>
              <Icon name={s.id} size={20} />
            </a>
          </li>
        ))}
      </ul>
      <a href="#about" className={styles.sail}>
        <span className={styles.sailLine} aria-hidden="true" />
        Scroll to set sail
      </a>
    </Step>
  )
}
