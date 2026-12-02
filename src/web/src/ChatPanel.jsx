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
      )}
    </article>
  );
}

export function ChatPanel({ chat, busy, onSend, onStop, onNewChat, onClose }) {
  const [draft, setDraft] = useState('');
  const panelRef = useRef(null);
  const logRef = useRef(null);
  const inputRef = useRef(null);
  const count = chat.messages.length;
  const last = chat.messages.at(-1);

  useLayoutEffect(() => {
    panelRef.current.scrollIntoView({ block: 'nearest' });
    if (count === 0) inputRef.current.focus();
  }, [count]);

  useLayoutEffect(() => {
    logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [count, last?.text, last?.state, last?.sources?.length]);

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
    <section ref={panelRef} id="chat" className="chat" aria-labelledby="chat-title">
      <div className="chat-top">
        <h2 id="chat-title">
          <Icon name="chat-bubble" />
          AI 검색 대화
        </h2>
        <div className="chat-actions">
          <button type="button" className="chat-new" onClick={onNewChat}>
            새 대화
          </button>
          <button type="button" className="chat-close" aria-label="대화 닫기" onClick={onClose}>
            ×
          </button>
        </div>
      </div>
      <div ref={logRef} className="chat-log" role="log" aria-label="대화 내용" aria-busy={busy}>
        {count === 0 && <p className="chat-empty">새 대화를 시작했어요. 궁금한 점을 입력해 주세요.</p>}
        {chat.messages.map((message) =>
          message.role === 'user' ? (
            <p key={message.id} className="bubble user">
              {message.text}
            </p>
          ) : (
            <AssistantMessage key={message.id} message={message} />
          ),
        )}
      </div>
      <form className="chat-form" onSubmit={submit}>
        <label className="sr" htmlFor="chat-input">
          이어서 질문하기
        </label>
        <input
          id="chat-input"
          ref={inputRef}
          type="text"
          autoComplete="off"
          enterKeyHint="send"
          maxLength={1000}
          placeholder="이어서 질문해 보세요"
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
    </section>
  );
}
