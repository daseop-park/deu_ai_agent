import { offlineAnswer } from './search.js';

export const FALLBACK_MESSAGE = '답변을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.';
export const TIMEOUT_MESSAGE = '답변이 늦어지고 있어요. 다시 시도해 주세요.';
export const CUT_MESSAGE = '답변이 중간에 끊겼어요. 다시 시도해 주세요.';
const STREAM_TIMEOUT = 90000;

/**
 * Incremental text/event-stream parser. Chunks may split events anywhere;
 * onEvent receives { event, data } once a blank line ends an event.
 */
export function createSSEParser(onEvent) {
  let buffer = '';
  return {
    push(text) {
      buffer += text;
      // A trailing \r may be the first half of \r\n split across chunks.
      const tail = buffer.endsWith('\r') ? '\r' : '';
      buffer = buffer.slice(0, buffer.length - tail.length).replace(/\r\n?/g, '\n') + tail;
      let end;
      while ((end = buffer.indexOf('\n\n')) !== -1) {
        const block = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        let event = 'message';
        const data = [];
        for (const line of block.split('\n')) {
          if (!line || line.startsWith(':')) continue;
          const colon = line.indexOf(':');
          const field = colon === -1 ? line : line.slice(0, colon);
          const value = colon === -1 ? '' : line.slice(colon + 1).replace(/^ /, '');
          if (field === 'event') event = value;
          if (field === 'data') data.push(value);
        }
        if (data.length) onEvent({ event, data: data.join('\n') });
      }
    },
  };
}

export function newSessionId(cryptoApi = globalThis.crypto) {
  if (cryptoApi.randomUUID) return cryptoApi.randomUUID();
  return Array.from(cryptoApi.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}

export function safeUrl(url) {
  try {
    return ['http:', 'https:'].includes(new URL(url).protocol);
  } catch {
    return false;
  }
}

/** Split answer text so each "[n]" with a matching source becomes a link piece. */
export function splitCitations(text, sources) {
  const byRef = new Map(sources.map((source) => [source.ref, source]));
  const pieces = [];
  let last = 0;
  for (const match of text.matchAll(/\[(\d+)\]/g)) {
    const source = byRef.get(Number(match[1]));
    if (!source) continue;
    if (match.index > last) pieces.push({ text: text.slice(last, match.index) });
    pieces.push({ ref: source.ref, url: source.url, title: source.title });
    last = match.index + match[0].length;
  }
  if (last < text.length) pieces.push({ text: text.slice(last) });
  return pieces;
}

export function initialChat(sessionId) {
  return { sessionId, open: false, messages: [] };
}

export const isActive = (message) => message?.state === 'waiting' || message?.state === 'streaming';

function update(state, id, change) {
  return {
    ...state,
    messages: state.messages.map((message) => (message.id === id ? { ...message, ...change(message) } : message)),
  };
}

function offlineMessage(answer) {
  return {
    state: 'done',
    status: '',
    note: answer.context,
    text: answer.title + '\n' + answer.detail,
    sources: answer.url ? [{ ref: 1, title: answer.label, url: answer.url, as_of: null }] : [],
  };
}

function applyEvent(state, { id, event, data }) {
  if (!isActive(state.messages.find((message) => message.id === id))) return state;
  switch (event) {
    case 'meta':
      return {
        ...update(state, id, () => ({ requestId: data.request_id ?? '' })),
        sessionId: data.session_id || state.sessionId,
      };
    case 'status':
      return update(state, id, () => ({ status: data.label ?? '' }));
    case 'token':
      return update(state, id, (message) => ({ state: 'streaming', status: '', text: message.text + (data.text ?? '') }));
    case 'sources':
      return update(state, id, () => ({ sources: (data.items ?? []).filter((source) => safeUrl(source.url)) }));
    case 'done':
      return update(state, id, (message) => ({ state: 'done', status: '', text: message.text || data.answer || '' }));
    case 'error':
      return update(state, id, () => ({ state: 'error', status: '', error: data.message || FALLBACK_MESSAGE }));
    default:
      return state;
  }
}

const failWith = (error) => (message) => (isActive(message) ? { state: 'error', status: '', error } : {});

export function chatReducer(state, action) {
  switch (action.type) {
    case 'ask':
      return {
        ...state,
        open: true,
        messages: [
          ...state.messages,
          { id: action.id + ':q', role: 'user', text: action.question },
          {
            id: action.id,
            role: 'assistant',
            state: 'waiting',
            status: '질문을 보내는 중',
            note: '',
            text: '',
            sources: [],
            error: '',
            requestId: '',
          },
        ],
      };
    case 'event':
      return applyEvent(state, action);
    case 'offline':
      // Only a question that got no stream at all falls back to the saved demo answer.
      return update(state, action.id, (message) =>
        message.state === 'waiting' ? offlineMessage(action.answer) : failWith(CUT_MESSAGE)(message),
      );
    case 'cancel':
      return update(state, action.id, (message) => (isActive(message) ? { state: 'cancelled', status: '' } : {}));
    case 'fail':
      return update(state, action.id, failWith(action.message));
    case 'end':
      return update(state, action.id, failWith(CUT_MESSAGE));
    case 'reset':
      return { ...initialChat(action.sessionId), open: action.open };
    default:
      return state;
  }
}

/**
 * Send one question to POST /api/chat/stream (SDD v1 8.3·8.4) and dispatch what happens.
 * Without the server (file page, static server, network down) the saved demo answer is used.
 */
export async function askCampus(
  question,
  {
    id,
    sessionId,
    signal,
    dispatch,
    request = fetch,
    offline = location.protocol === 'file:',
    deployed = import.meta.env?.MODE === 'release',
    now = new Date(),
    timeout = STREAM_TIMEOUT,
  },
) {
  if (offline) {
    dispatch({ type: 'offline', id, answer: offlineAnswer(question, now) });
    return;
  }
  const combined = AbortSignal.any([signal, AbortSignal.timeout(timeout)]);
  try {
    const response = await request(deployed ? '/api/chat/stream' : './api/chat/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
      body: JSON.stringify({ session_id: sessionId, message: question }),
      signal: combined,
    });
    if (!deployed && (response.status === 404 || response.status === 405)) {
      dispatch({ type: 'offline', id, answer: offlineAnswer(question, now) });
      return;
    }
    if (!response.ok || !response.body) {
      const body = await response.json().catch(() => null);
      dispatch({ type: 'fail', id, message: body?.message || FALLBACK_MESSAGE });
      return;
    }
    const parser = createSSEParser(({ event, data }) => dispatch({ type: 'event', id, event, data: JSON.parse(data) }));
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      parser.push(value);
    }
    dispatch({ type: 'end', id });
  } catch (error) {
    if (combined.aborted) {
      const timedOut = combined.reason?.name === 'TimeoutError';
      dispatch(timedOut ? { type: 'fail', id, message: TIMEOUT_MESSAGE } : { type: 'cancel', id });
    } else if (!deployed && error instanceof TypeError) {
      const saved = offlineAnswer(question, now);
      dispatch({ type: 'offline', id, answer: { ...saved, context: '오프라인 · ' + saved.context } });
    } else if (deployed && error instanceof TypeError) {
      dispatch({ type: 'fail', id, message: FALLBACK_MESSAGE });
    } else {
      dispatch({ type: 'fail', id, message: FALLBACK_MESSAGE });
    }
  }
}
