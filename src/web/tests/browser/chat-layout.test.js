import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { demo } from '../fixtures.js';

let browser, api, next, origin, stream;
before(async () => {
  api = createServer(async (req, res) => {
    if (req.url === '/api/web-data') {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ demo, campus: {
        meta: { collected_on: '2026-12-02' }, notices: [], schedule: { url: '/', events: [] },
      } }));
    } else if (req.url === '/api/chat/stream' && req.method === 'POST') {
      stream = res;
      res.writeHead(200, { 'Content-Type': 'text/event-stream' });
      res.write('event: status\ndata: {"label":"테스트 자료 확인 중"}\n\n');
    } else if (req.url.startsWith('/api/echo/')) {
      let body = '';
      for await (const chunk of req) body += chunk;
      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ method: req.method, url: req.url, body }));
    } else {
      res.writeHead(404).end();
    }
  });
  api.listen(0, '127.0.0.1');
  await once(api, 'listening');
  const probe = createServer();
  probe.listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const port = probe.address().port;
  await new Promise((resolve) => probe.close(resolve));
  origin = 'http://127.0.0.1:' + port;
  next = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', '-H', '127.0.0.1', '-p', String(port)], {
    env: { ...process.env, API_INTERNAL_URL: 'http://127.0.0.1:' + api.address().port, NEXT_TELEMETRY_DISABLED: '1' },
    stdio: 'inherit',
  });
  for (let tries = 0; tries < 100; tries++) {
    if (next.exitCode !== null) throw Error('Next exited during startup');
    if (await fetch(origin).then(r => r.ok).catch(() => false)) break;
    await delay(100);
  }
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  if (next && next.exitCode === null && next.signalCode === null) {
    const closed = once(next, 'close');
    next.kill('SIGTERM');
    await closed;
  }
  api?.closeAllConnections();
  if (api) await new Promise(resolve => api.close(resolve));
});

function send(event, data) {
  stream.write('event: ' + event + '\ndata: ' + JSON.stringify(data) + '\n\n');
}

test('the Next proxy preserves method, encoded path, query string, body and status', async () => {
  const path = '/api/echo/a%2Fb?key=1&key=2';
  const body = '{"question":"수강 신청"}';
  const response = await fetch(origin + path, { method: 'PATCH', body });
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { method: 'PATCH', url: path, body });
});

test('an offline browser uses the demo snapshot received from the server', async (t) => {
  const context = await browser.newContext();
  t.after(() => context.close());
  const page = await context.newPage();
  await page.goto(origin);
  const search = page.getByRole('searchbox');
  await search.fill('오늘 학식 뭐야?');
  await context.setOffline(true);
  await search.press('Enter');
  await page.getByText(demo.savedMeal.menu, { exact: false }).waitFor();
});

for (const width of [320, 390, 1440]) {
  test(`chat keeps the question, sources and composer usable at ${width}px`, async (t) => {
    const page = await browser.newPage({ viewport: { width, height: width === 320 ? 680 : 844 } });
    t.after(() => page.close());
    await page.goto(origin);
    const opener = page.getByRole('button', { name: '기말시험 언제야?' });
    await opener.click();
    await page.getByText('테스트 자료 확인 중').waitFor();
    assert.equal(await page.getByRole('searchbox').count(), 0);
    assert.equal(await page.getByRole('textbox').count(), 1);

    const title = '동의대학교 학사일정';
    const url = 'https://www.deu.ac.kr/www/scheduleList.do';
    send('token', { text: '학사일정에서 확인했어요. [1]' });
    await page.getByText('학사일정에서 확인했어요. [1]', { exact: true }).waitFor();
    send('sources', { items: [{ ref: 1, title, url, as_of: '2026-12-02' }] });
    send('done', {});
    stream.end();
    const details = page.locator('details');
    const citation = page.getByRole('link', { name: /출처 동의대학교 학사일정/ });
    await citation.waitFor();
    assert.equal(await citation.getAttribute('href'), url);
    assert.equal(await details.evaluate((el) => el.open), false);
    await details.locator('summary').press('Enter');
    await page.getByText('2026-12-02 기준').waitFor();
    assert.equal(await details.getByRole('link', { name: new RegExp(title) }).getAttribute('href'), url);
    await details.locator('summary').press('Space');
    assert.equal(await details.evaluate((el) => el.open), false);

    const input = page.getByRole('textbox');
    await input.fill('장학금 공지 보여줘');
    await input.press('Enter');
    await page.getByText('테스트 자료 확인 중').waitFor();
    send('token', { text: '첫 공지\n' + '다음 장학금 공지\n'.repeat(55) });
    const log = page.getByRole('log');
    await page.getByText(/^첫 공지/).waitFor();
    const question = await page.locator('.bubble.user').last().boundingBox();
    const bounds = await log.boundingBox();
    assert.ok(question.y >= bounds.y && question.y < bounds.y + bounds.height / 3);
    const scrollTo = (bottom) => log.evaluate((el, bottom) => new Promise((resolve) => {
      el.addEventListener('scroll', () => resolve(el.scrollTop), { once: true });
      el.scrollTop = bottom ? el.scrollHeight : el.scrollTop - 150;
    }), bottom);
    await scrollTo(true);
    send('token', { text: '추가된 공지\n'.repeat(8) });
    await page.getByText(/추가된 공지/).waitFor();
    assert.ok(await log.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop < 2));
    const readingPosition = await scrollTo(false);
    send('token', { text: '마지막 공지' });
    await page.getByText(/마지막 공지/).waitFor();
    assert.equal(await log.evaluate((el) => el.scrollTop), readingPosition);
    await page.setViewportSize({ width, height: 450 });
    await page.waitForFunction(() => {
      const box = document.querySelector('.chat-form').getBoundingClientRect();
      return box.top > 0 && box.bottom <= globalThis.innerHeight;
    });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    await page.getByRole('button', { name: '중단' }).click();
    await page.getByText('중단됨').waitFor();
    stream.end();
    await input.fill('작성 중');
    await page.getByRole('button', { name: '새 대화' }).click();
    assert.equal(await input.inputValue(), '');
    assert.equal(await log.locator('article').count(), 0);
    await page.getByRole('button', { name: /홈으로/ }).click();
    await opener.waitFor();
    assert.ok(await opener.evaluate((el) => el === document.activeElement));
  });
}
