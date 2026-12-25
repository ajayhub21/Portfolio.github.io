import { currentRole, earlierRoles } from '../../data/experience'
import { TagList } from '../ui/TagList'
import { Details } from '../voyage/Details'
import { Step } from '../voyage/Step'
import styles from './sections.module.css'

const highlights = [
  { value: '3 → 1', label: 'legacy apps merged' },
  { value: '15+', label: 'shared components' },
  { value: 'Live', label: 'real-time updates' },
]

export function Experience() {
  return (
    <Step stop="experience" id="experience" labelledBy="experience-title">
      <h2 id="experience-title" className={styles.title}>
        Software for airline ground teams.
      </h2>
      <p className={styles.line}>
        <span translate="no">{currentRole.company}</span>, 2022 to today
      </p>
      <dl className={styles.numbers}>
        {highlights.map(({ value, label }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <Details label="My work history" title="Work history">
        <section className={styles.role}>
          <h3>{currentRole.role}</h3>
          <p className={styles.meta}>
            <span translate="no">{currentRole.company}</span>, {currentRole.period}
          </p>
          {currentRole.groups?.map((group) => (
            <div key={group.title}>
              <h4>{group.title}</h4>
              <ul className={styles.points}>
                {group.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
          <TagList items={currentRole.stack ?? []} label="Technologies used at TCS" />
        </section>
        {earlierRoles.map((role) => (
          <section key={role.id} className={styles.role}>
            <h3>{role.role}</h3>
            <p className={styles.meta}>
              <span translate="no">{role.company}</span>, {role.period}
            </p>
            <p>{role.summary}</p>
          </section>
        ))}
      </Details>
    </Step>
  )
}
