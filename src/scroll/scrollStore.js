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

const stores = new WeakMap();

// Store-заглушка для случая «контейнер ещё не смонтирован» (target === null).
// Подписка ничего не делает, позиция всегда 0. Объект один на всё приложение,
// так что функция subscribe стабильна и useSyncExternalStore не переподписывается.
const EMPTY_STORE = {
  getY: () => 0,
  subscribe: () => () => {},
};

function createScrollStore(target) {
  const isWindow = target === window;
  const read = () => (isWindow ? window.scrollY : target.scrollTop);

  let y = read();
  const listeners = new Set();
  let frame = 0;
  let resizeObserver = null;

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
    target.addEventListener('scroll', onScroll, { passive: true });
    // Если меняется размер контейнера, может сдвинуться и scrollTop
    // (например, когда контент стал короче), поэтому перечитываем позицию.
    if (isWindow) {
      window.addEventListener('resize', onScroll);
    } else if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(onScroll);
      resizeObserver.observe(target);
    }
  }

  function stop() {
    target.removeEventListener('scroll', onScroll);
    if (isWindow) window.removeEventListener('resize', onScroll);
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
export function getScrollStore(target = window) {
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
export function getOffsetInScroll(element, target = window) {
  const rect = element.getBoundingClientRect();
  if (target === window) return rect.top + window.scrollY;
  return rect.top - target.getBoundingClientRect().top + target.scrollTop;
}

// Обратная совместимость: старый API на window.
export const subscribeScroll = (listener) => getScrollStore().subscribe(listener);
export const getScrollY = () => getScrollStore().getY();
