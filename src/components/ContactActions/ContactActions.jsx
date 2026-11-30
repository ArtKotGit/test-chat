import styles from './ContactActions.module.css';

export default function ContactActions({ name, status }) {
  return (
    <section className={styles.root}>
      <div className={styles.head}>
        <div className={styles.avatar} aria-hidden="true">
          {name[0]}
        </div>
        <div>
          <div className={styles.name}>{name}</div>
          {status && <div className={styles.status}>{status}</div>}
        </div>
      </div>

      <div className={styles.buttons}>
        <button type="button" className={styles.btnPrimary}>
          <span aria-hidden="true">＋</span> В записную книгу
        </button>
        <button type="button" className={styles.btn}>
          <span aria-hidden="true">⚠</span> Пожаловаться
        </button>
        <button type="button" className={styles.btnDanger}>
          <span aria-hidden="true">⛔</span> Заблокировать
        </button>
      </div>
    </section>
  );
}
