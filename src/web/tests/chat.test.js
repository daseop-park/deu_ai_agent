import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CUT_MESSAGE,
  TIMEOUT_MESSAGE,
  askCampus,
  chatReducer,
  createSSEParser,
  initialChat,
  newSessionId,
  splitCitations,
} from '../src/chat.js';

import { demo } from './fixtures.js';

const now = new Date('2026-11-25T15:05:00Z');
const source = { ref: 1, title: '대학생활 > 학사정보 > 학사일정', url: 'https://www.deu.ac.kr/www/scheduleList.do', as_of: '2026-12-02' };

function sse(event, data) {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

const fullStream =
  sse('meta', { request_id: 'req_1', session_id: 'server-session' }) +
  sse('status', { stage: 'searching', label: '학사일정 확인 중' }) +
  sse('token', { text: '기말시험은 ' }) +
  sse('token', { text: '12월 15일부터예요. [1]' }) +
  sse('sources', { items: [source, { ref: 2, title: 'bad', url: 'javascript:alert(1)', as_of: null }] }) +
  sse('done', { answer: '기말시험은 12월 15일부터예요. [1]', finish_reason: 'stop' });

/** A fetch stand-in whose body arrives in the given pieces. */
function streamOf(pieces, init = {}) {
  const encoder = new TextEncoder();
  return async (path, options) => {
    init.seen?.(path, options);
    const body = new ReadableStream({
      start(controller) {
        for (const piece of pieces) controller.enqueue(encoder.encode(piece));
        controller.close();
      },
    });
    return new Response(body, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
  };
}

/** Run askCampus against a request stub and return the final chat state. */
async function run(question, options) {
  let state = chatReducer(initialChat('client-session'), { type: 'ask', id: 'a', question });
  const dispatch = (action) => {
    state = chatReducer(state, action);
  };
  await askCampus(question, {
    id: 'a',
    sessionId: state.sessionId,
    signal: new AbortController().signal,
    dispatch,
    offline: false,
    demo,
    now,
    ...options,
  });
  return state;
}

test('the SSE parser handles events split across chunks', () => {
  const events = [];
  const parser = createSSEParser((event) => events.push(event));
  const text = ': keep-alive\n\n' + sse('token', { text: 'a' }) + 'event: token\r\ndata: {"text":\r\ndata: "b"}\r\n\r\n';
  for (let i = 0; i < text.length; i += 3) parser.push(text.slice(i, i + 3));
  assert.deepEqual(events, [
    { event: 'token', data: '{"text":"a"}' },
    { event: 'token', data: '{"text":\n"b"}' },
  ]);
});

test('a streamed answer collects tokens, safe sources and the server session', async () => {
  let request;
  const state = await run('기말시험 언제야?', {
    request: streamOf(fullStream.match(/[\s\S]{1,7}/g), { seen: (path, options) => (request = { path, options }) }),
  });
  assert.equal(request.path, '/api/chat/stream');
  assert.deepEqual(JSON.parse(request.options.body), { session_id: 'client-session', message: '기말시험 언제야?' });
  const [user, answer] = state.messages;
  assert.equal(user.text, '기말시험 언제야?');
  assert.equal(answer.state, 'done');
  assert.equal(answer.text, '기말시험은 12월 15일부터예요. [1]');
  assert.deepEqual(answer.sources, [source]);
  assert.equal(answer.requestId, 'req_1');
  assert.equal(state.sessionId, 'server-session');
});

test('server errors keep the request id and the message for the user', async () => {
  const stream = sse('meta', { request_id: 'req_9', session_id: 's' }) + sse('error', { code: 'INTERNAL', message: '오류가 발생했어요.' });
  const answer = (await run('질문', { request: streamOf([stream]) })).messages[1];
  assert.equal(answer.state, 'error');
  assert.equal(answer.error, '오류가 발생했어요.');
  assert.equal(answer.requestId, 'req_9');

  const rejected = await run(' ', {
    request: async () => Response.json({ code: 'INVALID_INPUT', message: '질문을 1~1,000자로 입력해 주세요.' }, { status: 400 }),
  });
  assert.equal(rejected.messages[1].error, '질문을 1~1,000자로 입력해 주세요.');
});

test('a stream that ends without done is reported as cut off', async () => {
  const stream = sse('meta', { request_id: 'r', session_id: 's' }) + sse('token', { text: '부분' });
  const answer = (await run('질문', { request: streamOf([stream]) })).messages[1];
  assert.equal(answer.state, 'error');
  assert.equal(answer.text, '부분');
  assert.equal(answer.error, CUT_MESSAGE);
});

test('stopping keeps the partial answer and marks it cancelled', async () => {
  const controller = new AbortController();
  const encoder = new TextEncoder();
  const request = async (_path, { signal }) =>
    new Response(
      new ReadableStream({
        start(stream) {
          stream.enqueue(encoder.encode(sse('token', { text: '중간까지' })));
          setTimeout(() => controller.abort(), 10);
          signal.addEventListener('abort', () => stream.error(signal.reason));
        },
      }),
    );
  const answer = (await run('질문', { request, signal: controller.signal })).messages[1];
  assert.equal(answer.state, 'cancelled');
  assert.equal(answer.text, '중간까지');
});

test('a server that never answers times out with a retry message', async () => {
  // Node does not keep the process alive for AbortSignal.timeout, so hold a timer while waiting.
  const request = (_path, { signal }) =>
    new Promise((_resolve, reject) => {
      const keepAlive = setTimeout(() => {}, 5000);
      signal.addEventListener('abort', () => {
        clearTimeout(keepAlive);
        reject(signal.reason);
      });
    });
  const answer = (await run('질문', { request, timeout: 20 })).messages[1];
  assert.equal(answer.state, 'error');
  assert.equal(answer.error, TIMEOUT_MESSAGE);
});

test('without the chat server the saved demo answer is used', async () => {
  const fileState = await run('오늘 학식 뭐야?', { offline: true, request: () => assert.fail('no request offline') });
  assert.match(fileState.messages[1].note, /시연용 식단 · 2026-11-25/);
  assert.equal(fileState.messages[1].sources[0].title, '공식 식단표 보기');

  const staticServer = await run('오늘 학식 뭐야?', { request: async () => new Response(null, { status: 405 }) });
  assert.equal(staticServer.messages[1].state, 'done');

  const network = await run('오늘 학식 뭐야?', {
    request: async () => {
      throw new TypeError('Failed to fetch');
    },
  });
  assert.match(network.messages[1].note, /^오프라인 · 시연용 식단/);
});

test('the deployed site reports an unavailable API instead of showing a saved answer', async () => {
  for (const request of [
    async (url) => {
      assert.equal(url, '/api/chat/stream');
      return new Response(null, { status: 404 });
    },
    async () => { throw new TypeError('network unavailable'); },
  ]) {
    const state = await run('기말시험 언제야?', { deployed: true, request });
    assert.equal(state.messages[1].state, 'error');
    assert.deepEqual(state.messages[1].sources, []);
  }
});

test('events for a conversation that was reset are ignored', () => {
  let state = chatReducer(initialChat('old'), { type: 'ask', id: 'a', question: 'q' });
  state = chatReducer(state, { type: 'reset', sessionId: 'new', open: true });
  const after = chatReducer(state, { type: 'event', id: 'a', event: 'token', data: { text: 'late' } });
  assert.deepEqual(after, { sessionId: 'new', open: true, messages: [] });
});

test('citations become links only when the source exists', () => {
  assert.deepEqual(splitCitations('[교내식당]\n운영시간 [1], 기타 [3]', [source]), [
    { text: '[교내식당]\n운영시간 ' },
    { ref: 1, url: source.url, title: source.title },
    { text: ', 기타 [3]' },
  ]);
});

test('session ids work without randomUUID', () => {
  const id = newSessionId({ getRandomValues: (bytes) => bytes.fill(171) });
  assert.equal(id, 'ab'.repeat(16));
});
