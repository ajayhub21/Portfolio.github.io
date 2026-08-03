import { useCallback, useRef } from 'react'
import { motion } from 'framer-motion'
import { FaExternalLinkAlt, FaGithub } from 'react-icons/fa'
import styles from './Projects.module.css'

const ProjectCard = ({ project, index }) => {
  const cardRef = useRef(null)

  const handleMouseMove = useCallback((e) => {
    const card = cardRef.current
    if (!card) return
    const rect = card.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const cx = rect.width / 2
    const cy = rect.height / 2
    const rotateX = ((y - cy) / cy) * -7
    const rotateY = ((x - cx) / cx) * 7
    const mouseX = (x / rect.width) * 100
    const mouseY = (y / rect.height) * 100
    card.style.setProperty('--rotateX', `${rotateX}deg`)
    card.style.setProperty('--rotateY', `${rotateY}deg`)
    card.style.setProperty('--mouseX', `${mouseX}%`)
    card.style.setProperty('--mouseY', `${mouseY}%`)
  }, [])

  const handleMouseLeave = useCallback(() => {
    const card = cardRef.current
    if (!card) return
    card.style.setProperty('--rotateX', '0deg')
    card.style.setProperty('--rotateY', '0deg')
    card.style.setProperty('--mouseX', '50%')
    card.style.setProperty('--mouseY', '50%')
  }, [])

  return (
    <motion.div
      ref={cardRef}
      className={styles.card}
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-50px' }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* CSS-driven cursor spotlight */}
      <div className={styles.spotlight} />

      <div className={styles.cardContent}>
        <h3 className={styles.cardTitle}>{project.title}</h3>
        <p className={styles.cardDesc}>{project.description}</p>
        <div className={styles.cardTags}>
          {project.tags?.map((tag) => (
            <span key={tag} className={styles.tag}>{tag}</span>
          ))}
        </div>
        {(project.github || project.live) && (
          <div className={styles.cardActions}>
            {project.github && (
              <a href={project.github} target="_blank" rel="noreferrer" className={styles.actionLink}>
                <FaGithub /> Code
              </a>
            )}
            {project.live && (
              <a href={project.live} target="_blank" rel="noreferrer" className={styles.actionLink}>
                <FaExternalLinkAlt /> Live
              </a>
            )}
          </div>
        )}
      </div>
    </motion.div>
  )
}

export default ProjectCard
