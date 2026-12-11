import { certifications, education } from '../../data/credentials'
import { Icon } from '../ui/Icon'
import { SectionHeader } from '../ui/SectionHeader'
import styles from './Credentials.module.css'

export function Credentials() {
  return (
    <section id="credentials" className="section" aria-labelledby="credentials-title">
      <div className="container">
        <SectionHeader id="credentials-title" index="05" label="Credentials" title="Certifications & education" />

        <div className={styles.grid}>
          <div className={styles.column} data-reveal>
            <h3 className={styles.heading}>
              <Icon name="award" size={16} />
              Certifications
            </h3>
            <ul className={styles.list}>
              {certifications.map((cert) => (
                <li key={cert.code} className={styles.item}>
                  <p className={styles.name}>{cert.name}</p>
                  <p className={styles.detail}>
                    <span translate="no">{cert.issuer}</span>
                    <span aria-hidden="true">·</span>
                    <abbr title={cert.name} className={styles.code}>
                      {cert.code}
                    </abbr>
                  </p>
                  <p className={styles.date}>
                    Issued {cert.issued}
                    {cert.credentialId && (
                      <>
                        {' · '}Credential ID <span translate="no">{cert.credentialId}</span>
                      </>
                    )}
                  </p>
                  {cert.url && (
                    <a href={cert.url} target="_blank" rel="noopener noreferrer" className={styles.verify}>
                      View credential
                      <Icon name="arrowUpRight" size={14} />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div className={styles.column} data-reveal>
            <h3 className={styles.heading}>
              <Icon name="graduation" size={16} />
              Education
            </h3>
            <div className={styles.item}>
              <p className={styles.name}>
                {education.degree}, {education.field}
              </p>
              <p className={styles.detail}>
                {education.institution}, {education.location}
              </p>
              <p className={styles.date}>
                {education.period}
                <span aria-hidden="true"> · </span>
                {education.grade}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
