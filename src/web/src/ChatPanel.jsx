import { useLayoutEffect, useRef, useState } from 'react';
import { Icon } from './Icons.jsx';
import { isActive, splitCitations } from './chat.js';

function AnswerText({ text, sources }) {
  return splitCitations(text, sources).map((piece, index) =>
    piece.url ? (
      <a key={index} className="cite" href={piece.url} target="_blank" rel="noopener noreferrer" title={piece.title}>
        [{piece.ref}]<span className="sr"> 출처 {piece.title}, 새 창</span>
      </a>
    ) : (
      piece.text
    ),
  );
}

function AssistantMessage({ message }) {
  const busy = isActive(message);
  return (
    <article className={'bubble bot ' + message.state} aria-label="AI 답변">
      <div className="bot-name"><Icon name="chat-bubble" />동의대 AI</div>
      {message.note && <p className="bubble-note">{message.note}</p>}
      {message.text && (
        <p className="bubble-text">
          <AnswerText text={message.text} sources={message.sources} />
        </p>
      )}
      {busy && message.status && (
        <p className="bubble-status">
          <span className="pulse" aria-hidden="true" />
          {message.status}
        </p>
      )}
      {message.state === 'cancelled' && <p className="bubble-flag">중단됨</p>}
      {message.state === 'error' && (
        <p className="bubble-error">
          {message.error}
          {message.requestId && <small>요청 ID {message.requestId}</small>}
        </p>
      )}
      {message.sources.length > 0 && (
        <details
          className="source-disclosure"
          onToggle={(event) => {
            const details = event.currentTarget;
            if (details.open) details.scrollIntoView({ block: 'nearest' });
          }}
        >
          <summary>
            <Icon name="document" />
            출처 {message.sources.length}개 <span className="source-show">보기</span><span className="source-hide">접기</span>
          </summary>
          <ol className="chat-sources" aria-label="출처">
            {message.sources.map((source) => (
              <li key={source.ref}>
                <a href={source.url} target="_blank" rel="noopener noreferrer">
                  <span className="ref">{source.ref}</span>
                  <span className="source-title">{source.title}</span>
                  {source.as_of && <small>{source.as_of} 기준</small>}
                  <Icon name="external" className="out" />
                </a>
              </li>
            ))}
          </ol>
        </details>
      )}
    </article>
  );
}

export function ChatPanel({ chat, busy, onSend, onStop, onNewChat, onClose }) {
  const [draft, setDraft] = useState('');
  const viewRef = useRef(null);
  const titleRef = useRef(null);
  const logRef = useRef(null);
  const inputRef = useRef(null);
  const followTail = useRef(false);
  const previousTop = useRef(0);
  const count = chat.messages.length;
  const last = chat.messages.at(-1);

  useLayoutEffect(() => {
    titleRef.current.focus({ preventScroll: true });
    // Some mobile keyboards resize only the visual viewport.
    const viewport = globalThis.visualViewport;
    if (!viewport) return;
    const view = viewRef.current;
    function fitViewport() {
      if (viewport.scale !== 1) return;
      view.style.height = viewport.height + 'px';
      view.style.top = viewport.offsetTop + 'px';
    }
    fitViewport();
    viewport.addEventListener('resize', fitViewport);
    viewport.addEventListener('scroll', fitViewport);
    return () => {
      viewport.removeEventListener('resize', fitViewport);
      viewport.removeEventListener('scroll', fitViewport);
    };
  }, []);

  useLayoutEffect(() => {
    const log = logRef.current;
    followTail.current = false;
    log.scrollTop = log.lastElementChild.offsetTop - log.firstElementChild.offsetTop;
    previousTop.current = log.scrollTop;
  }, [count]);

  useLayoutEffect(() => {
    if (followTail.current) {
      const log = logRef.current;
      log.scrollTop = log.scrollHeight;
      previousTop.current = log.scrollTop;
    }
  }, [last?.text, last?.state, last?.sources?.length]);

  function trackReadingPosition(event) {
    const log = event.currentTarget;
    if (log.scrollTop === previousTop.current) return;
    const nearEnd = log.scrollHeight - log.clientHeight - log.scrollTop <= 8;
    followTail.current = log.scrollTop > previousTop.current && nearEnd;
    previousTop.current = log.scrollTop;
  }

  function startNew() {
    setDraft('');
    inputRef.current.setCustomValidity('');
    inputRef.current.focus({ preventScroll: true });
    onNewChat();
  }

  function submit(event) {
    event.preventDefault();
    if (busy) return;
    const question = draft.trim();
    if (!question) {
      inputRef.current.setCustomValidity('궁금한 내용을 입력해 주세요.');
      inputRef.current.reportValidity();
      return;
    }
    setDraft('');
    onSend(question);
  }

  return (
    <main ref={viewRef} id="chat" className="chat" aria-labelledby="chat-title">
      <header className="chat-top">
        <div className="chat-bar">
          <h1 id="chat-title" ref={titleRef} tabIndex={-1}>
            <img src="/assets/deu-logo.png" alt="동의대학교" /> AI 검색
          </h1>
          <div className="chat-actions">
            <button type="button" className="chat-new" onClick={startNew}>
              <span aria-hidden="true">＋</span> 새 대화
            </button>
            <button type="button" className="chat-close" aria-label="대화 닫고 홈으로" onClick={onClose}>
              홈으로
            </button>
          </div>
        </div>
      </header>
      <div
        ref={logRef}
        className="chat-log"
        role="log"
        aria-label="대화 내용"
        aria-busy={busy}
        tabIndex={0}
        onScroll={trackReadingPosition}
      >
        {count === 0 && <p className="chat-empty">새 대화를 시작했어요. 궁금한 점을 입력해 주세요.</p>}
        {chat.messages.map((message, index) => message.role === 'user' && (
          <div key={message.id} className="chat-turn">
            <p className="bubble user">{message.text}</p>
            <AssistantMessage message={chat.messages[index + 1]} />
          </div>
        ))}
      </div>
      <div className="chat-compose">
        <form className="chat-form" onSubmit={submit}>
          <label className="sr" htmlFor="chat-input">
            {count ? '이어서 질문하기' : '질문하기'}
          </label>
          <input
            id="chat-input"
            ref={inputRef}
            type="text"
            autoComplete="off"
            enterKeyHint="send"
            maxLength={1000}
            placeholder={count ? '이어서 질문해 보세요' : '궁금한 점을 입력해 주세요'}
            value={draft}
            onChange={(event) => {
              event.target.setCustomValidity('');
              setDraft(event.target.value);
            }}
          />
          {busy ? (
            <button type="button" className="chat-stop" onClick={onStop}>
              <span className="stop-icon" aria-hidden="true" />
              중단
            </button>
          ) : (
            <button type="submit" className="chat-send" aria-label="질문 보내기">
              <Icon name="arrow" />
            </button>
          )}
        </form>
      </div>
    </main>
  );
}
