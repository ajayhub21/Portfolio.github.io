import { currentRole, earlierRoles } from '../../data/experience'
import { revealDelay } from '../../lib/style'
import { SectionHeader } from '../ui/SectionHeader'
import { TagList } from '../ui/TagList'
import styles from './Experience.module.css'

export function Experience() {
  return (
    <section id="experience" className="section" aria-labelledby="experience-title">
      <div className="container">
        <SectionHeader
          id="experience-title"
          index="02"
          label="Experience"
          title={
            <>
              Four years of enterprise frontend <span className="muted">at Tata Consultancy Services.</span>
            </>
          }
        />

        <ol className={styles.timeline}>
          <li className={styles.entry}>
            <div className={styles.meta} data-reveal>
              <p className={styles.period}>
                <time dateTime={currentRole.start}>Jul 2022</time> – Present
              </p>
              <p className={styles.location}>{currentRole.location}</p>
              <span className={styles.current}>Current role</span>
            </div>

            <article className={styles.card} data-reveal>
              <header className={styles.cardHeader}>
                <h3 className={styles.role}>{currentRole.role}</h3>
                <p className={styles.company} translate="no">
                  {currentRole.company}
                </p>
              </header>
              <p className={styles.summary}>{currentRole.summary}</p>

              <div className={styles.groups}>
                {currentRole.groups?.map((group, i) => (
                  <div key={group.title} className={styles.group} data-reveal style={revealDelay(i)}>
                    <h4 className={styles.groupTitle}>{group.title}</h4>
                    <ul className={styles.items}>
                      {group.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {currentRole.stack && (
                <div className={styles.stack}>
                  <TagList items={currentRole.stack} label="Technologies used at TCS" />
                </div>
              )}
            </article>
          </li>

          {earlierRoles.map((role) => (
            <li key={role.id} className={`${styles.entry} ${styles.earlier}`}>
              <div className={styles.meta} data-reveal>
                <p className={styles.period}>
                  <time dateTime={role.start}>{role.period.split(' – ')[0]}</time> –{' '}
                  <time dateTime={role.end}>{role.period.split(' – ')[1]}</time>
                </p>
                <p className={styles.location}>{role.location}</p>
              </div>
              <article className={styles.compact} data-reveal>
                <h3 className={styles.compactRole}>
                  {role.role} <span className={styles.compactCompany}>· {role.company}</span>
                </h3>
                <p className={styles.compactSummary}>{role.summary}</p>
              </article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
