import styles from './TagList.module.css'

interface TagListProps {
  items: string[]
  label: string
  size?: 'sm' | 'md'
}

/** Technology/skill list, dot-separated. Brand names are marked translate="no". */
export function TagList({ items, label, size = 'sm' }: TagListProps) {
  return (
    <ul className={`${styles.list} ${styles[size]}`} aria-label={label}>
      {items.map((item) => (
        <li key={item} className={styles.tag} translate="no">
          {item}
        </li>
      ))}
    </ul>
  )
}
