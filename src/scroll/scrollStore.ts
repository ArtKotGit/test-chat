// Хранилища позиции скролла: одно на каждый скролл-контейнер (window или DOM-элемент).
//
// Как это работает:
// - getScrollStore(target) возвращает store для target. Store создаётся при первом
//   обращении и кэшируется в WeakMap, поэтому все компоненты, подписанные на один
//   элемент, используют один store и один DOM-слушатель. Когда элемент удаляется
//   из DOM и на него больше нет ссылок, запись в WeakMap собирает GC.
// - Слушатель scroll вешается лениво, при первом подписчике, и снимается
//   при уходе последнего (подписчиков нет, значит нет и работы на скролле).
// - Подписчики оповещаются не чаще раза за кадр: события scroll копятся
//   в один requestAnimationFrame.
// - Store совместим с useSyncExternalStore: subscribe(listener) вызывает listener
//   без аргументов, а актуальное значение берётся через getY().

/** Скролл-контейнер: окно целиком или DOM-элемент со своим overflow. */
export type ScrollTarget = Window | HTMLElement;

export type ScrollListener = () => void;
export type Unsubscribe = () => void;

export interface ScrollStore {
  /** Текущая позиция скролла (scrollY для window, scrollTop для элемента). */
  getY(): number;
  /** Подписка в формате useSyncExternalStore. Ссылка на функцию стабильна. */
  subscribe(listener: ScrollListener): Unsubscribe;
}

const stores = new WeakMap<ScrollTarget, ScrollStore>();

// Store-заглушка для случая «контейнер ещё не смонтирован» (target === null).
// Подписка ничего не делает, позиция всегда 0. Объект один на всё приложение,
// так что функция subscribe стабильна и useSyncExternalStore не переподписывается.
const EMPTY_STORE: ScrollStore = {
  getY: () => 0,
  subscribe: () => () => {},
};

export function isWindow(target: ScrollTarget): target is Window {
  return target === window;
}

function createScrollStore(target: ScrollTarget): ScrollStore {
  const read = isWindow(target) ? () => window.scrollY : () => target.scrollTop;

  let y = read();
  const listeners = new Set<ScrollListener>();
  let frame = 0;
  let resizeObserver: ResizeObserver | null = null;

  function update() {
    frame = 0;
    y = read();
    listeners.forEach((listener) => listener());
  }

  function onScroll() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  function start() {
    y = read(); // пока подписчиков не было, позиция могла измениться
    // Если меняется размер контейнера, может сдвинуться и scrollTop
    // (например, когда контент стал короче), поэтому перечитываем позицию.
    if (isWindow(target)) {
      target.addEventListener('scroll', onScroll, { passive: true });
      target.addEventListener('resize', onScroll);
    } else {
      target.addEventListener('scroll', onScroll, { passive: true });
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(onScroll);
        resizeObserver.observe(target);
      }
    }
  }

  function stop() {
    if (isWindow(target)) {
      target.removeEventListener('scroll', onScroll);
      target.removeEventListener('resize', onScroll);
    } else {
      target.removeEventListener('scroll', onScroll);
    }
    resizeObserver?.disconnect();
    resizeObserver = null;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }

  return {
    getY: () => y,
    // Стрелочная функция создаётся один раз на store, поэтому её ссылка стабильна.
    // Это важно для useSyncExternalStore: новая функция subscribe = переподписка.
    subscribe: (listener) => {
      if (listeners.size === 0) start();
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) stop();
      };
    },
  };
}

/**
 * Store для скролл-контейнера.
 *   target === undefined → window (по умолчанию)
 *   target === null      → заглушка (контейнер ещё не смонтирован)
 *   target === Element   → скролл этого элемента (scrollTop)
 */
export function getScrollStore(target: ScrollTarget | null = window): ScrollStore {
  if (target === null || typeof window === 'undefined') return EMPTY_STORE;
  let store = stores.get(target);
  if (!store) {
    store = createScrollStore(target);
    stores.set(target, store);
  }
  return store;
}

/**
 * Позиция элемента в координатах скролла контейнера: при каком значении
 * scrollY/scrollTop верх элемента окажется у верхнего края контейнера.
 * Нужна, чтобы считать диапазоны для useScrollRange и внутри контейнера, и для window.
 */
export function getOffsetInScroll(element: Element, target: ScrollTarget = window): number {
  const rect = element.getBoundingClientRect();
  if (isWindow(target)) return rect.top + window.scrollY;
  return rect.top - target.getBoundingClientRect().top + target.scrollTop;
}

// Обратная совместимость: старый API на window.
export const subscribeScroll = (listener: ScrollListener): Unsubscribe =>
  getScrollStore().subscribe(listener);
export const getScrollY = (): number => getScrollStore().getY();
