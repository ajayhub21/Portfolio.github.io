import { certifications, education } from '../../data/credentials'
import { Icon } from '../ui/Icon'
import { Step } from '../voyage/Step'
import styles from './sections.module.css'

export function Credentials() {
  return (
    <Step stop="credentials" id="credentials" labelledBy="credentials-title">
      <h2 id="credentials-title" className={styles.title}>
        Always climbing.
      </h2>
      <ul className={styles.awards}>
        {certifications.map((cert) => (
          <li key={cert.code}>
            <Icon name="award" size={22} />
            <div>
              <h3>{cert.name}</h3>
              <p>
                <span translate="no">{cert.issuer}</span>, {cert.issued}
              </p>
              {cert.credentialId && (
                <p>
                  Credential ID <span translate="no">{cert.credentialId}</span>
                </p>
              )}
              {cert.url && (
                <a href={cert.url} target="_blank" rel="noopener noreferrer" className={styles.link}>
                  View credential
                </a>
              )}
            </div>
          </li>
        ))}
        <li>
          <Icon name="graduation" size={22} />
          <div>
            <h3>
              {education.degree}, {education.field}
            </h3>
            <p>
              {education.institution}, {education.period}
            </p>
            <p>{education.grade}</p>
          </div>
        </li>
      </ul>
    </Step>
  )
}
