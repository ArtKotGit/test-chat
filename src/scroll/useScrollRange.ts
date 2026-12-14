import { useEffect, useRef, useSyncExternalStore } from 'react';
import { getScrollStore } from './scrollStore';
import { useScrollTarget } from './ScrollTargetContext';

// Хуки скролла. Цель скролла определяется контекстом (см. useScrollTarget):
//   внутри ScrollTargetProvider → его элемент, иначе → window.

/** Прогресс скролла внутри диапазона: число от 0 до 1. */
export type ScrollProgress = number;

/**
 * Прогресс скролла внутри диапазона [start, end] в пикселях:
 *   y <= start → 0
 *   y >= end   → 1
 *   между      → (y - start) / (end - start)
 */
export function getRangeProgress(y: number, start: number, end: number): ScrollProgress {
  if (end <= start) return y >= end ? 1 : 0;
  return Math.min(1, Math.max(0, (y - start) / (end - start)));
}

/** Значение между from и to по прогрессу 0..1: interpolate(p, 0, 100) */
export const interpolate = (progress: ScrollProgress, from: number, to: number): number =>
  from + (to - from) * progress;

/**
 * Декларативный вариант: возвращает прогресс 0..1 для диапазона.
 * Компонент перерисовывается только пока скролл внутри диапазона: за его
 * пределами снапшот залипает на 0 или 1, useSyncExternalStore видит, что
 * значение не изменилось, и ререндера нет.
 *
 *   const p = useScrollProgress(300, 340);
 *   <Icon style={{ opacity: p }} />
 */
export function useScrollProgress(start: number, end: number): ScrollProgress {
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
 *   const ref = useRef<HTMLDivElement>(null);
 *   useScrollRange(300, 340, (p) => {
 *     ref.current!.style.transform = `translateY(${interpolate(p, 20, 0)}px)`;
 *   });
 */
export function useScrollRange(
  start: number,
  end: number,
  onProgress: (progress: ScrollProgress) => void,
): void {
  const store = getScrollStore(useScrollTarget());
  // Колбэк кладём в ref: можно передавать инлайн-функцию,
  // и при этом не переподписываться на каждом рендере.
  const callbackRef = useRef(onProgress);
  callbackRef.current = onProgress;

  useEffect(() => {
    let last: ScrollProgress | null = null;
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
// На сколько пикселей должен сдвинуться палец, чтобы касание считалось свайпом, а не тапом
const TOUCH_SLOP = 10;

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
export function useScrollSnap(start: number, end: number): void {
  const target = useScrollTarget();
  const store = getScrollStore(target);

  useEffect(() => {
    if (!target || end <= start) return;
    // Window и HTMLElement оба EventTarget: для touch-событий этого достаточно,
    // а вызов перегруженного addEventListener на объединении TS не разрешает.
    const events: EventTarget = target;

    /* если скроллится window */
//html, body { overscroll-behavior: none; }

/* если скроллится обёртка (ScrollContainer) */
//.scrollContainer { overscroll-behavior: none; }
    // Направление считаем по разнице «позиция в покое до жеста → позиция после
    // остановки», а не по соседним кадрам. Иначе отскок от края в iOS Safari
    // (rubber-band: позиция уходит за край и возвращается) переворачивает
    // направление: последний шаг отскока идёт в обратную сторону.
    let restY = store.getY(); // позиция, на которой скролл последний раз остановился
    let originY: number | null = null; // откуда начался текущий жест; null — скролла нет
    let timer = 0;
    let touching = false;
    // Касание становится новым жестом, только когда палец реально сдвинулся.
    // Тап поверх инерции (в iOS он её останавливает, и позиция может чуть
    // откатиться назад) не должен переписывать originY, иначе направление
    // считается от точки тапа и доскролл уходит в обратную сторону.
    let touchStartClientY = 0;
    let touchStartScrollY = 0;
    let touchIsSwipe = false;

    const snap = () => {
      timer = 0;
      const y = store.getY();
      const direction = originY === null ? 0 : Math.sign(y - originY);
      originY = null;
      restY = y;
      if (y <= start || y >= end || direction === 0) return;
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      target.scrollTo({
        top: direction > 0 ? end : start,
        behavior: reduceMotion ? 'auto' : 'smooth',
      });
    };

    const schedule = () => {
      window.clearTimeout(timer);
      // Пока палец на экране, не доскролливаем: ждём touchend
      timer = touching ? 0 : window.setTimeout(snap, SNAP_IDLE_DELAY);
    };

    const onTouchStart = (e: Event) => {
      touching = true;
      window.clearTimeout(timer);
      timer = 0;
      touchStartClientY = (e as TouchEvent).touches[0]?.clientY ?? 0;
      touchStartScrollY = store.getY();
      touchIsSwipe = false;
    };
    const onTouchMove = (e: Event) => {
      if (touchIsSwipe) return;
      const clientY = (e as TouchEvent).touches[0]?.clientY ?? touchStartClientY;
      if (Math.abs(clientY - touchStartClientY) < TOUCH_SLOP) return;
      touchIsSwipe = true;
      // Новый свайп (в том числе поверх ещё идущей инерции) отсчитываем
      // от позиции в момент касания
      originY = touchStartScrollY;
    };
    // После отпускания может идти инерционный скролл: его события
    // перезапускают таймер, так что доскролл начнётся, когда инерция затихнет
    const onTouchEnd = (e: Event) => {
      if ((e as TouchEvent).touches.length > 0) return; // на экране остался другой палец
      touching = false;
      schedule();
    };

    const unsubscribe = store.subscribe(() => {
      // Первое событие после покоя (колесо, клавиатура, scrollTo) — начало жеста
      if (originY === null) originY = restY;
      schedule();
    });

    const opts: AddEventListenerOptions = { passive: true };
    events.addEventListener('touchstart', onTouchStart, opts);
    events.addEventListener('touchmove', onTouchMove, opts);
    events.addEventListener('touchend', onTouchEnd, opts);
    events.addEventListener('touchcancel', onTouchEnd, opts);

    return () => {
      window.clearTimeout(timer);
      unsubscribe();
      events.removeEventListener('touchstart', onTouchStart, opts);
      events.removeEventListener('touchmove', onTouchMove, opts);
      events.removeEventListener('touchend', onTouchEnd, opts);
      events.removeEventListener('touchcancel', onTouchEnd, opts);
    };
  }, [target, store, start, end]);
}
