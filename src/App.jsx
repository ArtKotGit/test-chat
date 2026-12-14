import { useState } from 'react';
import Chat from './components/Chat/Chat';
import ProfileCard from './components/ProfileCard/ProfileCard.jsx';
import ContactActions from './components/ContactActions/ContactActions.jsx';
import AppBar from './components/AppBar/AppBar.jsx';
import { ScrollTargetProvider } from './scroll/ScrollTargetContext';
import ScrollContainer from './scroll/ScrollContainer';
import styles from './App.module.css';

// Режим скролла для проверки:
//   по умолчанию        → скроллится элемент-обёртка (ScrollContainer)
//   ?scroll=window      → скроллится window, как раньше
const SCROLL_IN_WINDOW = new URLSearchParams(window.location.search).get('scroll') === 'window';

const ME = 'me';

const initialMessages = [
  { id: 1, authorId: 'anna', author: 'Анна', text: 'Привет! Успеваем к пятнице с релизом?', time: '10:02' },
  { id: 2, authorId: ME, author: 'Я', text: 'Привет. Почти: осталась форма оплаты и пара багов в профиле.', time: '10:04' },
  { id: 3, authorId: 'anna', author: 'Анна', text: 'Форму оплаты можно перенести на следующий спринт, если что.', time: '10:05' },
  { id: 4, authorId: ME, author: 'Я', text: 'Отлично, тогда в пятницу выкатываем без неё. Баги закрою до четверга.', time: '10:07' },
  { id: 5, authorId: 'anna', author: 'Анна', text: 'Договорились 👍 Тестировщикам скажу, чтобы начали в четверг после обеда.', time: '10:08' },
  { id: 6, authorId: 'anna', author: 'Анна', text: 'И ещё: дизайнеры прислали новые иконки для профиля.', time: '10:09' },
  { id: 7, authorId: ME, author: 'Я', text: 'Супер, где они лежат?', time: '10:10' },
  { id: 8, authorId: 'anna', author: 'Анна', text: 'В Figma, в разделе «Profile v2». Там же макет пустого состояния.', time: '10:11' },
  { id: 9, authorId: ME, author: 'Я', text: 'Вижу. Пустое состояние добавлю вместе с багфиксами, там немного работы.', time: '10:13' },
  { id: 10, authorId: 'anna', author: 'Анна', text: 'Отлично. А что с аналитикой? Нужно отправлять событие при открытии профиля.', time: '10:14' },
  { id: 11, authorId: ME, author: 'Я', text: 'Событие уже есть, но без параметра источника. Добавлю source: push | menu | deeplink.', time: '10:16' },
  { id: 12, authorId: 'anna', author: 'Анна', text: 'Да, этого хватит.', time: '10:16' },
  { id: 13, authorId: 'anna', author: 'Анна', text: 'Маркетинг ещё просил баннер на главной на время релиза, но это уже точно не к пятнице.', time: '10:17' },
  { id: 14, authorId: ME, author: 'Я', text: 'Согласен, баннер давай в следующий спринт вместе с оплатой.', time: '10:19' },
  { id: 15, authorId: ME, author: 'Я', text: 'Заведу задачи, чтобы не потерялось.', time: '10:19' },
  { id: 16, authorId: 'anna', author: 'Анна', text: 'Спасибо! Тогда созвон в четверг в 16:00, чтобы свериться перед релизом?', time: '10:21' },
  { id: 17, authorId: ME, author: 'Я', text: 'Да, подходит. Скинь приглашение в календарь.', time: '10:22' },
  { id: 18, authorId: 'anna', author: 'Анна', text: 'Отправила ✅', time: '10:23' },
  { id: 19, authorId: ME, author: 'Я', text: 'Получил, до четверга!', time: '10:24' },
];

const summary = {
  title: 'Краткое содержание',
  points: [
    'Релиз запланирован на пятницу.',
    'Форма оплаты переносится на следующий спринт.',
    'Баги в профиле закрываются до четверга.',
    'Тестирование стартует в четверг после обеда.',
  ],
};

export default function App() {
  const [messages, setMessages] = useState(initialMessages);

  const handleSend = (text) => {
    const time = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    setMessages((prev) => [...prev, { id: Date.now(), authorId: ME, author: 'Я', text, time }]);
  };

  const page = (
    <>
      <AppBar title="Анна" phone="+7 (999) 123-45-67" />
      <main className={styles.page}>
        <ProfileCard name="Иван Петров" phone="+7 (999) 123-45-67" />
        <ContactActions name="Анна" status="был(а) недавно" />
        <div style={{
          height: 300,
          backgroundColor: 'green'
        }}>place</div>
        <div className={styles.chatSlot}>
          <Chat
            title="Анна"
            subtitle="был(а) недавно"
            currentUserId={ME}
            messages={messages}
            summary={summary}
            onSend={handleSend}
          />
        </div>
      </main>
    </>
  );

  if (SCROLL_IN_WINDOW) {
    return <div className={styles.app}>{page}</div>;
  }

  // Все хуки скролла внутри провайдера (AppBar, Chat) подписываются
  // на ScrollContainer, а не на window. AppBar остаётся position: fixed —
  // контейнер на весь экран, так что визуально ничего не меняется.
  return (
    <ScrollTargetProvider>
      <ScrollContainer>
        <div className={styles.app}>{page}</div>
      </ScrollContainer>
    </ScrollTargetProvider>
  );
}
