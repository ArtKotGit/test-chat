import { useEffect, useRef, useSyncExternalStore } from 'react';
import { getScrollY, subscribeScroll } from './scrollStore.js';

/**
 * Прогресс скролла внутри диапазона [start, end] в пикселях:
 *   scrollY <= start → 0
 *   scrollY >= end   → 1
 *   между            → (scrollY - start) / (end - start)
 */
export function getRangeProgress(y, start, end) {
  if (end <= start) return y >= end ? 1 : 0;
  return Math.min(1, Math.max(0, (y - start) / (end - start)));
}

/** Значение между from и to по прогрессу 0..1: interpolate(p, 0, 100) */
export const interpolate = (progress, from, to) => from + (to - from) * progress;

/**
 * Декларативный вариант: возвращает прогресс 0..1 для диапазона.
 * Компонент перерисовывается только пока скролл внутри диапазона
 * (за его пределами значение залипает на 0 или 1 и ререндеров нет).
 *
 *   const p = useScrollProgress(300, 340);
 *   <Icon style={{ opacity: p }} />
 */
export function useScrollProgress(start, end) {
  return useSyncExternalStore(
    subscribeScroll,
    () => getRangeProgress(getScrollY(), start, end),
    () => 0,
  );
}

/**
 * Императивный вариант без ререндеров — для частых/тяжёлых анимаций.
 * onProgress вызывается при каждом изменении прогресса.
 *
 *   const ref = useRef(null);
 *   useScrollRange(300, 340, (p) => {
 *     ref.current.style.transform = `translateY(${interpolate(p, 20, 0)}px)`;
 *   });
 */
export function useScrollRange(start, end, onProgress) {
  const callbackRef = useRef(onProgress);
  callbackRef.current = onProgress;

  useEffect(() => {
    let last = null;
    const run = () => {
      const p = getRangeProgress(getScrollY(), start, end);
      if (p !== last) {
        last = p;
        callbackRef.current(p);
      }
    };
    run();
    return subscribeScroll(run);
  }, [start, end]);
}
