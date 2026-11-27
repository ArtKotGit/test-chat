import './ProfileCard.css';

export default function ProfileCard({ name, phone, avatarUrl }) {
  const initials = name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <section className="card profile-card">
      {avatarUrl ? (
        <img className="profile-card__avatar" src={avatarUrl} alt={name} />
      ) : (
        <div className="profile-card__avatar profile-card__avatar--placeholder" aria-hidden="true">
          {initials}
        </div>
      )}
      <div className="profile-card__info">
        <div className="profile-card__label">Мой профиль</div>
        <div className="profile-card__name">{name}</div>
        <a className="profile-card__phone" href={`tel:${phone.replace(/[^\d+]/g, '')}`}>
          {phone}
        </a>
      </div>
    </section>
  );
}
