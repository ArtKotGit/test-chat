import './ContactActions.css';

export default function ContactActions({ name, status }) {
  return (
    <section className="card contact-actions">
      <div className="contact-actions__head">
        <div className="contact-actions__avatar" aria-hidden="true">
          {name[0]}
        </div>
        <div>
          <div className="contact-actions__name">{name}</div>
          {status && <div className="contact-actions__status">{status}</div>}
        </div>
      </div>

      <div className="contact-actions__buttons">
        <button type="button" className="contact-actions__btn contact-actions__btn--primary">
          <span aria-hidden="true">＋</span> В записную книгу
        </button>
        <button type="button" className="contact-actions__btn">
          <span aria-hidden="true">⚠</span> Пожаловаться
        </button>
        <button type="button" className="contact-actions__btn contact-actions__btn--danger">
          <span aria-hidden="true">⛔</span> Заблокировать
        </button>
      </div>
    </section>
  );
}
