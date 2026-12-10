import { profile, professionalSocials } from '../../data/profile'
import { useCopy } from '../../hooks/useCopy'
import { Button } from '../ui/Button'
import { Icon, type IconName } from '../ui/Icon'
import { SectionHeader } from '../ui/SectionHeader'
import styles from './Contact.module.css'

interface Channel {
  icon: IconName
  label: string
  value: string
  href: string
  external?: boolean
  download?: string
}

const channels: Channel[] = [
  { icon: 'mail', label: 'Email', value: profile.email, href: `mailto:${profile.email}` },
  ...professionalSocials.map((s) => ({
    icon: s.id as IconName,
    label: s.label,
    value: s.handle,
    href: s.href,
    external: true,
  })),
  { icon: 'phone', label: 'Phone', value: profile.phone, href: profile.phoneHref },
  { icon: 'file', label: 'Resume', value: 'PDF download', href: profile.resumeUrl, download: profile.resumeFileName },
]

export function Contact() {
  const { state, copy } = useCopy()

  return (
    <section id="contact" className={`section ${styles.section}`} aria-labelledby="contact-title">
      <div className={styles.glow} aria-hidden="true" />
      <div className="container">
        <SectionHeader
          id="contact-title"
          index="06"
          label="Contact"
          title={
            <>
              Let&rsquo;s build something reliable. <span className="muted">My inbox is open.</span>
            </>
          }
          lead={`Whether it’s a frontend role, a project or a question about my work, email is the fastest way to reach me. I’m based in ${profile.location} and open to relocation.`}
        />

        <div className={styles.layout}>
          <div className={styles.primary} data-reveal>
            <p className={styles.emailLabel}>Email</p>
            <a href={`mailto:${profile.email}`} className={styles.email}>
              {profile.email}
            </a>
            <div className={styles.actions}>
              <Button href={`mailto:${profile.email}`} size="lg">
                <Icon name="mail" size={18} />
                Send an Email
              </Button>
              <Button variant="secondary" size="lg" onClick={() => copy(profile.email)}>
                <Icon name={state === 'copied' ? 'check' : 'copy'} size={18} />
                {state === 'copied' ? 'Copied' : 'Copy Email'}
              </Button>
            </div>
            <p className={styles.status} role="status" aria-live="polite">
              {state === 'copied' && 'Email address copied to clipboard.'}
              {state === 'error' && 'Couldn’t copy automatically — select the address above instead.'}
            </p>
          </div>

          <ul className={styles.channels} data-reveal>
            {channels.map((channel) => (
              <li key={channel.label}>
                <a
                  href={channel.href}
                  className={styles.channel}
                  {...(channel.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  {...(channel.download ? { download: channel.download } : {})}
                >
                  <span className={styles.channelIcon}>
                    <Icon name={channel.icon} size={18} />
                  </span>
                  <span className={styles.channelText}>
                    <span className={styles.channelLabel}>{channel.label}</span>
                    <span className={styles.channelValue}>{channel.value}</span>
                  </span>
                  <Icon name={channel.download ? 'download' : 'arrowUpRight'} size={16} className={styles.channelArrow} />
                  {channel.external && <span className="visually-hidden"> (opens in a new tab)</span>}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
