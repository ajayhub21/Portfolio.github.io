import { earlierProjects, projects } from '../../data/projects'
import { ProjectCard } from '../projects/ProjectCard'
import { SectionHeader } from '../ui/SectionHeader'
import styles from './Projects.module.css'

export function Projects() {
  return (
    <section id="projects" className="section" aria-labelledby="projects-title">
      <div className="container">
        <SectionHeader
          id="projects-title"
          index="03"
          label="Selected work"
          title={
            <>
              Featured projects <span className="muted">— the problem, the approach and my part in it.</span>
            </>
          }
          lead="Most of my work is proprietary client software, so these show architecture rather than screenshots."
        />

        <div className={styles.grid}>
          {projects.map((project, i) => (
            <ProjectCard key={project.id} project={project} index={i} />
          ))}
        </div>

        <div className={styles.archive} data-reveal>
          <h3 className={styles.archiveTitle}>Earlier work</h3>
          <ul className={styles.archiveList}>
            {earlierProjects.map((p) => (
              <li key={p.title} className={styles.archiveItem}>
                <span className={styles.archiveYear}>{p.year}</span>
                <div className={styles.archiveMain}>
                  <p className={styles.archiveName}>{p.title}</p>
                  <p className={styles.archiveDesc}>{p.description}</p>
                </div>
                <span className={styles.archiveContext}>{p.context}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
