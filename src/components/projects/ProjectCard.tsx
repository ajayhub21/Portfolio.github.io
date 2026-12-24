import type { Project } from '../../data/projects'
import { Icon } from '../ui/Icon'
import { TagList } from '../ui/TagList'
import { ProjectVisual } from './ProjectVisual'
import styles from './ProjectCard.module.css'

interface ProjectCardProps {
  project: Project
}

export function ProjectCard({ project }: ProjectCardProps) {
  const titleId = `project-${project.id}`

  return (
    <article className={`${styles.card} ${project.featured ? styles.featured : ''}`} aria-labelledby={titleId} data-reveal>
      <div className={styles.visual}>
        <ProjectVisual kind={project.visual} />
      </div>

      <div className={styles.body}>
        <p className={styles.meta}>{project.context}</p>
        <h3 id={titleId} className={styles.title}>
          {project.title}
        </h3>

        <dl className={styles.story}>
          <div>
            <dt>Problem</dt>
            <dd>{project.problem}</dd>
          </div>
          <div>
            <dt>Solution</dt>
            <dd>{project.solution}</dd>
          </div>
          <div>
            <dt>My contribution</dt>
            <dd>
              <ul className={styles.contribution}>
                {project.contribution.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </dd>
          </div>
        </dl>

        <div className={styles.footer}>
          <TagList items={project.stack} label={`${project.title} technologies`} />

          {project.links.length > 0 ? (
            <div className={styles.links}>
              {project.links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.link}
                >
                  <Icon name={link.kind === 'source' ? 'github' : 'arrowUpRight'} size={15} />
                  {link.label}
                  <span className="visually-hidden"> for {project.title} (opens in a new tab)</span>
                </a>
              ))}
            </div>
          ) : (
            project.availability && (
              <p className={styles.private}>
                <Icon name="lock" size={14} />
                {project.availability}
              </p>
            )
          )}
        </div>
      </div>
    </article>
  )
}
