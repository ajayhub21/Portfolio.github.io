import { profile, professionalSocials } from '../../data/profile'
import { useCopy } from '../../hooks/useCopy'
import { Button } from '../ui/Button'
import { Icon, type IconName } from '../ui/Icon'
import { Step } from '../voyage/Step'
import styles from './sections.module.css'

export function Contact() {
  const { state, copy } = useCopy()

  return (
    <Step stop="contact" id="contact" labelledBy="contact-title">
      <h2 id="contact-title" className={styles.display}>
        Let&rsquo;s talk.
      </h2>
      <a href={`mailto:${profile.email}`} className={styles.email}>
        {profile.email}
      </a>
      <div className={styles.actions}>
        <Button href={`mailto:${profile.email}`} size="lg">
          <Icon name="mail" size={18} />
          Email Me
        </Button>
        <Button variant="secondary" size="lg" onClick={() => copy(profile.email)}>
          <Icon name={state === 'copied' ? 'check' : 'copy'} size={18} />
          {state === 'copied' ? 'Copied' : 'Copy Email'}
        </Button>
      </div>
      <p className={styles.status} role="status" aria-live="polite">
        {state === 'copied' && 'Email address copied to clipboard.'}
        {state === 'error' && 'Couldn’t copy automatically. Select the address above instead.'}
      </p>
      <ul className={styles.channels} aria-label="Other ways to reach me">
        {professionalSocials.map((s) => (
          <li key={s.id}>
            <a href={s.href} target="_blank" rel="noopener noreferrer" className={styles.link}>
              <Icon name={s.id as IconName} size={18} />
              {s.label}
              <span className="visually-hidden"> (opens in a new tab)</span>
            </a>
          </li>
        ))}
        <li>
          <a href={profile.phoneHref} className={styles.link}>
            <Icon name="phone" size={18} />
            {profile.phone}
          </a>
        </li>
        <li>
          <a href={profile.resumeUrl} download={profile.resumeFileName} className={styles.link}>
            <Icon name="file" size={18} />
            Resume
          </a>
        </li>
      </ul>
    </Step>
  )
}
