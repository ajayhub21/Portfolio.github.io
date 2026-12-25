import { skillGroups, topSkills } from '../../data/skills'
import { TagList } from '../ui/TagList'
import { Details } from '../voyage/Details'
import { Step } from '../voyage/Step'
import styles from './sections.module.css'

export function Skills() {
  return (
    <Step stop="skills" id="skills" labelledBy="skills-title">
      <h2 id="skills-title" className={styles.title}>
        What lifts my work.
      </h2>
      <ul className={styles.skills} aria-label="Main skills">
        {topSkills.map((skill) => (
          <li key={skill} translate="no">
            {skill}
          </li>
        ))}
      </ul>
      <Details label="All my skills" title="All my skills">
        <dl className={styles.story}>
          {skillGroups.map((group) => (
            <div key={group.id}>
              <dt>{group.title}</dt>
              <dd>
                <TagList items={group.skills} label={`${group.title} skills`} />
              </dd>
            </div>
          ))}
        </dl>
      </Details>
    </Step>
  )
}
