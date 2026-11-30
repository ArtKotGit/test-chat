import { useScrollTargetRef } from './ScrollTargetContext.jsx';
import styles from './ScrollContainer.module.css';

/**
 * Элемент-обёртка, внутри которой происходит скролл вместо window.
 * Регистрирует себя в ближайшем ScrollTargetProvider, поэтому все хуки
 * скролла внутри провайдера подписываются на него, а не на window.
 *
 *   <ScrollTargetProvider>
 *     <ScrollContainer>...</ScrollContainer>
 *   </ScrollTargetProvider>
 */
export default function ScrollContainer({ className = '', children, ...rest }) {
  const ref = useScrollTargetRef();
  return (
    <div ref={ref} className={`${styles.root} ${className}`.trim()} {...rest}>
      {children}
    </div>
  );
}
