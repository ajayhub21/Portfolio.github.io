import { profile } from '../../data/profile'
import { Step } from '../voyage/Step'
import styles from './sections.module.css'

export function About() {
  return (
    <Step stop="about" id="about" labelledBy="about-title">
      <h2 id="about-title" className={styles.title}>
        I make complex work feel simple.
      </h2>
      <p className={styles.line}>
        {profile.experience} building enterprise apps. {profile.relocation}.
      </p>
    </Step>
  )
}
