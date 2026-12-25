import { earlierProjects, projects, type Project } from '../../data/projects'
import { ProjectVisual } from '../projects/ProjectVisual'
import { Icon } from '../ui/Icon'
import { TagList } from '../ui/TagList'
import { Details } from '../voyage/Details'
import { Step } from '../voyage/Step'
import styles from './sections.module.css'

/** Five islands, one per project. */
export function Projects() {
  return (
    <section id="projects" aria-labelledby="projects-title">
      <h2 id="projects-title" className="visually-hidden">
        Projects
      </h2>
      {projects.map((project, i) => (
        <ProjectStop key={project.id} project={project} position={`Project ${i + 1} of ${projects.length}`} last={i === projects.length - 1} />
      ))}
    </section>
  )
}

function ProjectStop({ project, position, last }: { project: Project; position: string; last: boolean }) {
  const titleId = `project-${project.id}`
  return (
    <Step as="article" stop={project.id} labelledBy={titleId}>
      <p className={styles.position}>{position}</p>
      <h3 id={titleId} className={styles.title}>
        {project.tagline}
      </h3>
      <p className={styles.line}>{project.title}</p>
      <TagList items={project.stack.slice(0, 3)} label={`Main technologies in ${project.title}`} />
      <div className={styles.more}>
        <Details label="How it works" about={project.title} title={project.title}>
          <ProjectVisual kind={project.visual} />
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
              <dt>My part</dt>
              <dd>
                <ul className={styles.points}>
                  {project.contribution.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>
          <TagList items={project.stack} label={`All technologies in ${project.title}`} />
          {project.availability && (
            <p className={styles.private}>
              <Icon name="lock" size={14} />
              {project.availability}
            </p>
          )}
        </Details>
        {project.links
          .filter((link) => link.kind === 'source')
          .map((link) => (
            <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className={styles.link}>
              <Icon name="github" size={18} />
              {link.label}
              <span className="visually-hidden"> for {project.title} (opens in a new tab)</span>
            </a>
          ))}
        {last && (
          <Details label="Earlier work" title="Earlier work">
            {earlierProjects.map((item) => (
              <section key={item.title} className={styles.role}>
                <h3>{item.title}</h3>
                <p className={styles.meta}>
                  {item.context}, {item.year}
                </p>
                <p>{item.description}</p>
                <TagList items={item.stack} label={`Technologies in ${item.title}`} />
              </section>
            ))}
          </Details>
        )}
      </div>
    </Step>
  )
}
