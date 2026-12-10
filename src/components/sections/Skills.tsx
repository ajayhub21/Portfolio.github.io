import { skillGroups } from '../../data/skills'
import { revealDelay } from '../../lib/style'
import { SectionHeader } from '../ui/SectionHeader'
import { TagList } from '../ui/TagList'
import styles from './Skills.module.css'

export function Skills() {
  return (
    <section id="skills" className="section" aria-labelledby="skills-title">
      <div className="container">
        <SectionHeader
          id="skills-title"
          index="04"
          label="Skills"
          title={
            <>
              The toolkit <span className="muted">I use to ship and maintain production frontends.</span>
            </>
          }
        />

        <ul className={styles.grid}>
          {skillGroups.map((group, i) => (
            <li key={group.id} className={`${styles.group} ${styles[group.id] ?? ''}`} data-reveal style={revealDelay(i % 3)}>
              <h3 className={styles.title}>{group.title}</h3>
              <p className={styles.description}>{group.description}</p>
              <TagList items={group.skills} label={`${group.title} skills`} size="md" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
