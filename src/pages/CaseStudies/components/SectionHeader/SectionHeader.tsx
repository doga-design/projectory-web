import styles from './SectionHeader.module.css';

interface SectionHeaderProps {
  eyebrow: string;
  /** Line breaks in the copy are kept. */
  title: string;
  accent: 'lime' | 'coral';
}

/** A section's centred eyebrow and title. */
const SectionHeader = ({ eyebrow, title, accent }: SectionHeaderProps) => (
  <header className={`${styles.header} ${styles[accent]}`}>
    <p className={styles.eyebrow}>{eyebrow}</p>
    <h2 className={styles.title}>{title}</h2>
  </header>
);

export default SectionHeader;
