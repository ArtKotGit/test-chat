import { useLayoutEffect, useRef, useState } from 'react';

// Сколько пикселей блока остаётся видимым, когда он прилипает к верху области скролла
const VISIBLE_PX = 40;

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
      className={`chat-summary ${open ? 'chat-summary--open' : ''}`}
      style={{ top }}
    >
      <button
        type="button"
        className="chat-summary__toggle"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span className="chat-summary__icon" aria-hidden>✦</span>
        <span className="chat-summary__title">{title}</span>
        <span className="chat-summary__chevron" aria-hidden>▾</span>
      </button>

      {open && (
        <ul className="chat-summary__list">
          {points.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
