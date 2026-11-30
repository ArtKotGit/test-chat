import { createContext, useContext, useMemo, useState } from 'react';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import type { ScrollTarget } from './scrollStore';

// Контекст сообщает вложенным компонентам, какой элемент сейчас скролл-контейнер.
//
// Как это работает:
// - ScrollTargetProvider хранит элемент в useState. Ref задаётся снаружи:
//   любой потомок вешает ref={useScrollTargetRef()} на нужный элемент.
//   Это callback-ref (setState): когда элемент монтируется, React вызывает его,
//   провайдер перерисовывается, и все хуки скролла внутри получают элемент.
// - Сам провайдер на scroll не подписывается. Подписка, троттлинг и отписка
//   живут в scrollStore.ts, а контекст только говорит, на что подписываться.
// - Значение по умолчанию null означает «провайдера нет». Так можно отличить
//   «провайдера нет» (тогда скроллим window) от «провайдер есть, но элемент
//   ещё не смонтирован» (тогда пока не подписываемся).

interface ScrollTargetContextValue {
  element: HTMLElement | null;
  setElement: Dispatch<SetStateAction<HTMLElement | null>>;
}

const ScrollTargetContext = createContext<ScrollTargetContextValue | null>(null);

export interface ScrollTargetProviderProps {
  children?: ReactNode;
}

export function ScrollTargetProvider({ children }: ScrollTargetProviderProps) {
  const [element, setElement] = useState<HTMLElement | null>(null);

  // useMemo: без него value был бы новым объектом на каждом рендере
  // провайдера, и все потребители перерисовывались бы зря.
  const value = useMemo(() => ({ element, setElement }), [element]);

  return <ScrollTargetContext.Provider value={value}>{children}</ScrollTargetContext.Provider>;
}

/** Callback-ref, который регистрирует элемент как скролл-контейнер. */
export type ScrollTargetRef = (element: HTMLElement | null) => void;

/**
 * Callback-ref для элемента, который скроллится.
 *
 *   <ScrollTargetProvider>
 *     <List />   // внутри: <div ref={useScrollTargetRef()} style={{ overflow: 'auto' }}>
 *   </ScrollTargetProvider>
 */
export function useScrollTargetRef(): ScrollTargetRef {
  const ctx = useContext(ScrollTargetContext);
  if (!ctx) throw new Error('useScrollTargetRef must be used within ScrollTargetProvider');
  return ctx.setElement; // setState стабилен, ссылка не меняется между рендерами
}

/**
 * Решает, на что подписываться:
 *   - внутри ScrollTargetProvider: на его элемент (null, пока он не смонтирован);
 *   - без провайдера: на window.
 */
export function useScrollTarget(): ScrollTarget | null {
  const ctx = useContext(ScrollTargetContext);
  if (ctx) return ctx.element; // может быть null, тогда store-заглушка
  return typeof window !== 'undefined' ? window : null;
}
