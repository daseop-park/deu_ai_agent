import { useLayoutEffect, useReducer, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Header, Categories, CampusBoard, UpcomingSchedule, Footer } from './CampusLayout.jsx';
import { ChatPanel } from './ChatPanel.jsx';
import { IconSymbols } from './Icons.jsx';
import { SearchHero } from './SearchPanel.jsx';
import { askCampus, chatReducer, initialChat, isActive, newSessionId } from './chat.js';

function App() {
  const [query, setQuery] = useState('');
  const [chat, dispatch] = useReducer(chatReducer, null, () => initialChat(newSessionId()));
  const inputRef = useRef(null);
  const homePosition = useRef(null);
  const controller = useRef(null);
  const nextId = useRef(0);
  const busy = isActive(chat.messages.at(-1));

  useLayoutEffect(() => {
    if (!chat.open && homePosition.current) {
      const { trigger, scrollY } = homePosition.current;
      globalThis.scrollTo(0, scrollY);
      trigger.focus({ preventScroll: true });
      homePosition.current = null;
    }
  }, [chat.open]);

  function stop() {
    controller.current?.abort();
    controller.current = null;
  }

  // Every entry point (search box, suggestions, follow-up box) continues the current conversation.
  function ask(question) {
    stop();
    const id = 'm' + ++nextId.current;
    const abort = new AbortController();
    controller.current = abort;
    dispatch({ type: 'ask', id, question });
    askCampus(question, { id, sessionId: chat.sessionId, signal: abort.signal, dispatch }).finally(() => {
      if (controller.current === abort) controller.current = null;
    });
  }

  function changeQuery(value) {
    inputRef.current.setCustomValidity('');
    setQuery(value);
  }

  function search(question) {
    homePosition.current = {
      trigger: document.activeElement === document.body ? inputRef.current : document.activeElement,
      scrollY: globalThis.scrollY,
    };
    changeQuery(question);
    ask(question);
  }

  function reset(open) {
    stop();
    dispatch({ type: 'reset', sessionId: newSessionId(), open });
  }

  function close() {
    setQuery('');
    reset(false);
  }

  return (
    <>
      <IconSymbols />
      <div hidden={chat.open}>
        <a className="skip" href="#query">
          검색창으로 이동
        </a>
        <Header />
        <main>
          <SearchHero query={query} inputRef={inputRef} onChange={changeQuery} onSearch={search} />
          <div className="content wrap">
            <Categories />
            <CampusBoard onSearch={search} />
            <UpcomingSchedule />
          </div>
        </main>
        <Footer />
      </div>
      {chat.open && (
        <ChatPanel chat={chat} busy={busy} onSend={ask} onStop={stop} onNewChat={() => reset(true)} onClose={close} />
      )}
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
