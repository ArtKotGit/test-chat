import styles from './Message.module.css';

export default function Message({ message, isOwn, showAuthor }) {
  return (
    <div className={`${styles.root} ${isOwn ? styles.own : styles.other}`}>
      {!isOwn && (
        <div
          className={styles.avatar}
          aria-hidden
          style={{ visibility: showAuthor ? 'visible' : 'hidden' }}
        >
          {message.author?.[0]}
        </div>
      )}
      <div className={styles.bubble}>
        {!isOwn && showAuthor && <div className={styles.author}>{message.author}</div>}
        <div>{message.text}</div>
        <div className={styles.time}>{message.time}</div>
      </div>
    </div>
  );
}
