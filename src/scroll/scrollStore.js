// Глобальное хранилище позиции скролла.
// Один слушатель scroll на всё приложение (троттлинг через requestAnimationFrame),
// компоненты подписываются через хуки из useScrollRange.js.

let scrollY = typeof window !== 'undefined' ? window.scrollY : 0;
const listeners = new Set();
let frame = 0;

function update() {
  frame = 0;
  scrollY = window.scrollY;
  listeners.forEach((listener) => listener());
}

function onScroll() {
  if (!frame) frame = requestAnimationFrame(update);
}

export function subscribeScroll(listener) {
  if (listeners.size === 0) {
    scrollY = window.scrollY;
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
  }
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    }
  };
}

export const getScrollY = () => scrollY;
