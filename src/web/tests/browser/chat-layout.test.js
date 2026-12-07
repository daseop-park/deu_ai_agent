import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { createServer } from 'vite';

let browser, server, stream;
before(async () => {
  server = await createServer({
    logLevel: 'error',
    server: { port: 0 },
    plugins: [{
      name: 'chat-test-stream',
      configureServer(app) {
        app.middlewares.use('/api/chat/stream', (_request, response) => {
          stream = response;
          response.writeHead(200, { 'Content-Type': 'text/event-stream' });
          response.write('event: status\ndata: {"label":"테스트 자료 확인 중"}\n\n');
        });
      },
    }],
  });
  await server.listen();
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  await server?.close();
});

function send(event, data) {
  stream.write('event: ' + event + '\ndata: ' + JSON.stringify(data) + '\n\n');
}

for (const width of [320, 390, 1440]) {
  test(`chat keeps the question, sources and composer usable at ${width}px`, async (t) => {
    const page = await browser.newPage({ viewport: { width, height: width === 320 ? 680 : 844 } });
    t.after(() => page.close());
    await page.goto(server.resolvedUrls.local[0]);
    const opener = page.getByRole('button', { name: '기말시험 언제야?' });
    await opener.click();
    await page.getByText('테스트 자료 확인 중').waitFor();
    assert.equal(await page.getByRole('searchbox').count(), 0);
    assert.equal(await page.getByRole('textbox').count(), 1);

    const title = '동의대학교 학사일정';
    const url = 'https://www.deu.ac.kr/www/scheduleList.do';
    send('token', { text: '학사일정에서 확인했어요. [1]' });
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
