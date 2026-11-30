import type { ComponentPropsWithoutRef } from 'react';
import { useScrollTargetRef } from './ScrollTargetContext';
import styles from './ScrollContainer.module.css';

export type ScrollContainerProps = ComponentPropsWithoutRef<'div'>;

/**
 * Элемент-обёртка, внутри которой происходит скролл вместо window.
 * Регистрирует себя в ближайшем ScrollTargetProvider, поэтому все хуки
 * скролла внутри провайдера подписываются на него, а не на window.
 *
 *   <ScrollTargetProvider>
 *     <ScrollContainer>...</ScrollContainer>
 *   </ScrollTargetProvider>
 */
export default function ScrollContainer({ className = '', children, ...rest }: ScrollContainerProps) {
  const ref = useScrollTargetRef();
  return (
    <div ref={ref} className={`${styles.root} ${className}`.trim()} {...rest}>
      {children}
    </div>
  );
}
