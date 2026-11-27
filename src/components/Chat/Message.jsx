export default function Message({ message, isOwn, showAuthor }) {
  return (
    <div className={`message ${isOwn ? 'message--own' : 'message--other'}`}>
      {!isOwn && (
        <div
          className="message__avatar"
          aria-hidden
          style={{ visibility: showAuthor ? 'visible' : 'hidden' }}
        >
          {message.author?.[0]}
        </div>
      )}
      <div className="message__bubble">
        {!isOwn && showAuthor && <div className="message__author">{message.author}</div>}
        <div className="message__text">{message.text}</div>
        <div className="message__time">{message.time}</div>
      </div>
    </div>
  );
}
