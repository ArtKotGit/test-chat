import { useLayoutEffect, useRef, useState } from 'react';
import styles from './ChatSummary.module.css';

// Сколько пикселей блока остаётся видимым, когда он прилипает к верху области скролла
const VISIBLE_PX = 40;

/** @param {{ title?: string, points?: string[] }} props */
export default function ChatSummary({ title = 'Краткое содержание', points = [] }) {
  const [open, setOpen] = useState(true);
  const [top, setTop] = useState(0);
  const ref = useRef(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // sticky-отступ считается от внутреннего края паддинга контейнера скролла,
    // поэтому паддинг вычитаем, чтобы видимыми оставались ровно VISIBLE_PX
    const update = () => {
      const padTop = parseFloat(getComputedStyle(el.parentElement).paddingTop) || 0;
      setTop(Math.min(0, VISIBLE_PX - el.offsetHeight - padTop));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={open ? `${styles.root} ${styles.open}` : styles.root}
      style={{ top }}
    >
      <button
        type="button"
        className={styles.toggle}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span aria-hidden>✦</span>
        <span className={styles.title}>{title}</span>
        <span className={styles.chevron} aria-hidden>▾</span>
      </button>

      {open && (
        <ul className={styles.list}>
          {points.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
