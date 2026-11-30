import { interpolate, useScrollProgress } from '../../scroll/useScrollRange.js';
import styles from './AppBar.module.css';

// Диапазоны скролла (px), в которых проигрываются анимации appbar
const RANGES = {
  shadow: [0, 24],
  title: [120, 180],
  phone: [300, 340],
};

export default function AppBar({ title, phone }) {
  const shadow = useScrollProgress(...RANGES.shadow);
  const titleP = useScrollProgress(...RANGES.title);
  const phoneP = useScrollProgress(...RANGES.phone);

  return (
    <header
      className={styles.root}
      style={{ boxShadow: `0 2px 12px rgba(15, 23, 42, ${interpolate(shadow, 0, 0.08)})` }}
    >
      <div className={styles.inner}>
        <div
          className={styles.title}
          style={{
            opacity: titleP,
            transform: `translateY(${interpolate(titleP, 8, 0)}px)`,
          }}
        >
          {title}
        </div>

        <a
          className={styles.phone}
          href={`tel:${phone.replace(/[^\d+]/g, '')}`}
          aria-label={`Позвонить: ${title}`}
          style={{
            opacity: phoneP,
            pointerEvents: phoneP > 0.5 ? 'auto' : 'none',
          }}
          tabIndex={phoneP > 0.5 ? 0 : -1}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path
              fill="currentColor"
              d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.02-.24c1.12.37 2.33.57 3.57.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.61 21 3 13.39 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1.02l-2.2 2.2Z"
            />
          </svg>
        </a>
      </div>
    </header>
  );
}
