import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { FormEvent, RefObject } from 'react';
import { interpolate, useScrollRange, useScrollSnap } from '../../scroll/useScrollRange';
import { getOffsetInScroll, isWindow } from '../../scroll/scrollStore';
import type { ScrollTarget } from '../../scroll/scrollStore';
import { useScrollTarget } from '../../scroll/ScrollTargetContext';
import ChatSummary from './ChatSummary.jsx';
import Message from './Message.jsx';
import styles from './Chat.module.css';

// Высота фиксированного AppBar — заголовок должен исчезнуть, когда доедет до него
const APP_BAR_HEIGHT = 56;
// За сколько пикселей скролла заголовок плавно исчезает (opacity 1 → 0)
const HEADER_FADE_DISTANCE = 60;
// Диапазон скролла, в котором чат расширяется до ширины всей страницы
const EXPAND_START = 430;
const EXPAND_END = 494;

export interface ChatMessage {
  id: string | number;
  authorId: string;
  author: string;
  text: string;
  time: string;
}

export interface ChatSummaryData {
  title?: string;
  points?: string[];
}

export interface ChatProps {
  title: string;
  currentUserId: string;
  messages: ChatMessage[];
  summary?: ChatSummaryData;
  onSend?: (text: string) => void;
}

/** Диапазон скролла [start, end] */
type ScrollRange = readonly [start: number, end: number];

/**
 * Пишет в элемент --vw — ширину скролл-контейнера без вертикального скроллбара
 * (100vw его включает и дал бы горизонтальный скролл).
 * Для window это ширина <html>, для элемента-обёртки — его clientWidth.
 */
function useViewportWidthVar(
  ref: RefObject<HTMLElement | null>,
  target: ScrollTarget | null,
): void {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !target) return;
    const box: HTMLElement = isWindow(target) ? document.documentElement : target;
    const update = () => el.style.setProperty('--vw', `${box.clientWidth}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(box);
    return () => observer.disconnect();
  }, [ref, target]);
}

/**
 * Диапазон скролла [start, end], в котором заголовок исчезает.
 * Зависит от положения заголовка в скролл-контейнере, поэтому пересчитывается
 * при ресайзе и при изменении высоты контента над чатом.
 */
function useHeaderFadeRange(
  headerRef: RefObject<HTMLElement | null>,
  target: ScrollTarget | null,
): ScrollRange {
  // До первого замера — диапазон «в бесконечности», чтобы заголовок оставался видимым
  const [range, setRange] = useState<ScrollRange>([Infinity, Infinity]);

  useLayoutEffect(() => {
    const header = headerRef.current;
    if (!header || !target) return;

    const measure = () => {
      const top = getOffsetInScroll(header, target);
      const end = Math.max(0, top - APP_BAR_HEIGHT);
      const start = Math.max(0, end - HEADER_FADE_DISTANCE);
      setRange((prev) => (prev[0] === start && prev[1] === end ? prev : [start, end]));
    };

    measure();
    const observer = new ResizeObserver(measure);
    // Высота контента: у window растёт body, у обёртки — её дети
    // (размер самой обёртки фиксирован и от контента не зависит)
    if (isWindow(target)) observer.observe(document.body);
    else for (const child of target.children) observer.observe(child);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [headerRef, target]);

  return range;
}

export default function Chat({ title, currentUserId, messages, summary, onSend }: ChatProps) {
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const chatRef = useRef<HTMLElement>(null);

  const scrollTarget = useScrollTarget();
  const [fadeStart, fadeEnd] = useHeaderFadeRange(headerRef, scrollTarget);
  useScrollRange(fadeStart, fadeEnd, (p) => {
    if (headerRef.current) headerRef.current.style.opacity = String(interpolate(p, 1, 0));
  });

  // Расширение на всю ширину: прогресс уходит в CSS (--chat-expand),
  // сами размеры считаются в Chat.module.css и корректно переживают ресайз
  useViewportWidthVar(chatRef, scrollTarget);
  useScrollRange(EXPAND_START, EXPAND_END, (p) => {
    chatRef.current?.style.setProperty('--chat-expand', String(p));
  });
  // Не даём чату застрять в полу-расширенном состоянии:
  // вниз — докручиваем до EXPAND_END, вверх — до EXPAND_START
  useScrollSnap(EXPAND_START, EXPAND_END);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages]);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    onSend?.(text);
    setDraft('');
  };

  return (
    <section className={styles.root} ref={chatRef}>
      <header className={styles.header} ref={headerRef}>{title}</header>

      <div className={styles.messages} ref={listRef}>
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

      <form className={styles.composer} onSubmit={submit}>
        <input
          className={styles.input}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Напишите сообщение…"
          aria-label="Сообщение"
        />
        <button className={styles.send} type="submit" disabled={!draft.trim()}>
          Отправить
        </button>
      </form>
    </section>
  );
}
