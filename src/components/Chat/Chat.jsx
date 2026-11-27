import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { interpolate, useScrollRange } from '../../scroll/useScrollRange.js';
import ChatSummary from './ChatSummary.jsx';
import Message from './Message.jsx';
import './Chat.css';

// Высота фиксированного AppBar — заголовок должен исчезнуть, когда доедет до него
const APP_BAR_HEIGHT = 56;
// За сколько пикселей скролла заголовок плавно исчезает (opacity 1 → 0)
const HEADER_FADE_DISTANCE = 60;
// Диапазон скролла, в котором чат расширяется до ширины всей страницы
const EXPAND_START = 430;
const EXPAND_END = 494;

/**
 * Пишет в элемент --vw — ширину вьюпорта без вертикального скроллбара
 * (100vw его включает и дал бы горизонтальный скролл).
 */
function useViewportWidthVar(ref) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const update = () => el.style.setProperty('--vw', `${root.clientWidth}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(root);
    return () => observer.disconnect();
  }, [ref]);
}

/**
 * Диапазон скролла [start, end], в котором заголовок исчезает.
 * Зависит от положения заголовка на странице, поэтому пересчитывается при ресайзе
 * и при изменении высоты контента над чатом.
 */
function useHeaderFadeRange(headerRef) {
  // До первого замера — диапазон «в бесконечности», чтобы заголовок оставался видимым
  const [range, setRange] = useState([Infinity, Infinity]);

  useLayoutEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    const measure = () => {
      const top = header.getBoundingClientRect().top + window.scrollY;
      const end = Math.max(0, top - APP_BAR_HEIGHT);
      const start = Math.max(0, end - HEADER_FADE_DISTANCE);
      setRange((prev) => (prev[0] === start && prev[1] === end ? prev : [start, end]));
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [headerRef]);

  return range;
}

export default function Chat({ title, currentUserId, messages, summary, onSend }) {
  const [draft, setDraft] = useState('');
  const listRef = useRef(null);
  const headerRef = useRef(null);
  const chatRef = useRef(null);

  const [fadeStart, fadeEnd] = useHeaderFadeRange(headerRef);
  useScrollRange(fadeStart, fadeEnd, (p) => {
    if (headerRef.current) headerRef.current.style.opacity = interpolate(p, 1, 0);
  });

  // Расширение на всю ширину: прогресс уходит в CSS (--chat-expand),
  // сами размеры считаются в Chat.css и корректно переживают ресайз
  useViewportWidthVar(chatRef);
  useScrollRange(EXPAND_START, EXPAND_END, (p) => {
    chatRef.current?.style.setProperty('--chat-expand', p);
  });

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages]);

  const submit = (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    onSend?.(text);
    setDraft('');
  };

  return (
    <section className="chat" ref={chatRef}>
      <header className="chat__header" ref={headerRef}>{title}</header>

      <div className="chat__messages" ref={listRef}>
        {summary && <ChatSummary title={summary.title} points={summary.points} />}

        {messages.map((m, i) => {
          const prev = messages[i - 1];
          return (
            <Message
              key={m.id}
              message={m}
              isOwn={m.authorId === currentUserId}
              showAuthor={!prev || prev.authorId !== m.authorId}
            />
          );
        })}
      </div>

      <form className="chat__composer" onSubmit={submit}>
        <input
          className="chat__input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Напишите сообщение…"
          aria-label="Сообщение"
        />
        <button className="chat__send" type="submit" disabled={!draft.trim()}>
          Отправить
        </button>
      </form>
    </section>
  );
}
