import { useEffect, useRef, useSyncExternalStore } from 'react';
import { getScrollStore } from './scrollStore.js';
import { useScrollTarget } from './ScrollTargetContext.jsx';

// Хуки скролла. Цель скролла определяется контекстом (см. useScrollTarget):
//   внутри ScrollTargetProvider → его элемент, иначе → window.

/**
 * Прогресс скролла внутри диапазона [start, end] в пикселях:
 *   y <= start → 0
 *   y >= end   → 1
 *   между      → (y - start) / (end - start)
 */
export function getRangeProgress(y, start, end) {
  if (end <= start) return y >= end ? 1 : 0;
  return Math.min(1, Math.max(0, (y - start) / (end - start)));
}

/** Значение между from и to по прогрессу 0..1: interpolate(p, 0, 100) */
export const interpolate = (progress, from, to) => from + (to - from) * progress;

/**
 * Декларативный вариант: возвращает прогресс 0..1 для диапазона.
 * Компонент перерисовывается только пока скролл внутри диапазона: за его
 * пределами снапшот залипает на 0 или 1, useSyncExternalStore видит, что
 * значение не изменилось, и ререндера нет.
 *
 *   const p = useScrollProgress(300, 340);
 *   <Icon style={{ opacity: p }} />
 */
export function useScrollProgress(start, end) {
  const store = getScrollStore(useScrollTarget());
  // store.subscribe стабилен для одного элемента. Когда меняется цель
  // (например, контейнер смонтировался), меняется store, и React
  // автоматически переподписывается на новый.
  return useSyncExternalStore(
    store.subscribe,
    () => getRangeProgress(store.getY(), start, end),
    () => 0,
  );
}

/**
 * Императивный вариант без ререндеров, для частых или тяжёлых анимаций.
 * onProgress вызывается при каждом изменении прогресса.
 *
 *   const ref = useRef(null);
 *   useScrollRange(300, 340, (p) => {
 *     ref.current.style.transform = `translateY(${interpolate(p, 20, 0)}px)`;
 *   });
 */
export function useScrollRange(start, end, onProgress) {
  const store = getScrollStore(useScrollTarget());
  // Колбэк кладём в ref: можно передавать инлайн-функцию,
  // и при этом не переподписываться на каждом рендере.
  const callbackRef = useRef(onProgress);
  callbackRef.current = onProgress;

  useEffect(() => {
    let last = null;
    const run = () => {
      const p = getRangeProgress(store.getY(), start, end);
      if (p !== last) {
        last = p;
        callbackRef.current(p);
      }
    };
    run(); // сразу применяем текущее состояние, не дожидаясь первого скролла
    return store.subscribe(run);
  }, [store, start, end]);
}

// Сколько миллисекунд позиция не должна меняться, чтобы считать скролл законченным
const SNAP_IDLE_DELAY = 120;

/**
 * Доскролл: если пользователь остановился внутри диапазона (start, end),
 * позиция плавно докручивается до границы по направлению последнего движения:
 * вниз → до end, вверх → до start.
 *
 * Срабатывает только после остановки скролла, чтобы не бороться
 * с колесом или пальцем пользователя. Сам доскролл заканчивается ровно
 * на границе, а граница не входит в диапазон, поэтому повторно он не запускается.
 *
 *   useScrollSnap(430, 494);
 */
export function useScrollSnap(start, end) {
  const target = useScrollTarget();
  const store = getScrollStore(target);

  useEffect(() => {
    if (!target || end <= start) return;

    let lastY = store.getY();
    let direction = 0; // 1 — вниз, -1 — вверх, 0 — ещё не двигались
    let timer = 0;

    const snap = () => {
      timer = 0;
      const y = store.getY();
      if (y <= start || y >= end || direction === 0) return;
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      target.scrollTo({
        top: direction > 0 ? end : start,
        behavior: reduceMotion ? 'auto' : 'smooth',
      });
    };

    const schedule = () => {
      clearTimeout(timer);
      // Пока палец на экране, не доскролливаем: ждём touchend
      timer = touching ? 0 : setTimeout(snap, SNAP_IDLE_DELAY);
    };

    let touching = false;
    const onTouchStart = () => {
      touching = true;
      clearTimeout(timer);
      timer = 0;
    };
    // После отпускания может идти инерционный скролл: его события
    // перезапускают таймер, так что доскролл начнётся, когда инерция затихнет
    const onTouchEnd = (e) => {
      if (e.touches.length > 0) return; // на экране остался другой палец
      touching = false;
      schedule();
    };

    const unsubscribe = store.subscribe(() => {
      const y = store.getY();
      if (y !== lastY) direction = y > lastY ? 1 : -1;
      lastY = y;
      schedule();
    });

    const opts = { passive: true };
    target.addEventListener('touchstart', onTouchStart, opts);
    target.addEventListener('touchend', onTouchEnd, opts);
    target.addEventListener('touchcancel', onTouchEnd, opts);

    return () => {
      clearTimeout(timer);
      unsubscribe();
      target.removeEventListener('touchstart', onTouchStart, opts);
      target.removeEventListener('touchend', onTouchEnd, opts);
      target.removeEventListener('touchcancel', onTouchEnd, opts);
    };
  }, [target, store, start, end]);
}
