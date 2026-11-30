import styles from './ProfileCard.module.css';

export default function ProfileCard({ name, phone, avatarUrl }) {
  const initials = name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <section className={styles.root}>
      {avatarUrl ? (
        <img className={styles.avatar} src={avatarUrl} alt={name} />
      ) : (
        <div className={styles.avatarPlaceholder} aria-hidden="true">
          {initials}
        </div>
      )}
      <div className={styles.info}>
        <div className={styles.label}>Мой профиль</div>
        <div className={styles.name}>{name}</div>
        <a className={styles.phone} href={`tel:${phone.replace(/[^\d+]/g, '')}`}>
          {phone}
        </a>
      </div>
    </section>
  );
}
