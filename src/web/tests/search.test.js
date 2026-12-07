import test from 'node:test';
import assert from 'node:assert/strict';
import { offlineAnswer } from '../src/search.js';

import { demo } from './fixtures.js';

const now = new Date('2026-11-25T15:05:00Z');

test('without the server the dated demo menu is still shown', () => {
  const meal = offlineAnswer('오늘 학식 뭐야?', demo, now);
  assert.match(meal.context, /시연용 식단 · 2026-11-25/);
  assert.equal(meal.detail, demo.savedMeal.menu);
  assert.equal(meal.url, demo.savedMeal.source);
  assert.equal(meal.label, '공식 식단표 보기');
});

test('the saved menu is labelled as today only on its own date', () => {
  const meal = offlineAnswer('오늘 학식 뭐야?', demo, new Date('2026-11-25T03:00:00Z'));
  assert.match(meal.context, /^오늘의 학식/);
});

test('other questions point to the matching school page without the server', () => {
  const guide = offlineAnswer('도서관 운영시간이 어떻게 돼?', demo, now);
  assert.equal(guide.url, demo.guides[0].url);
  assert.match(guide.title, /서버에 연결되지 않아/);
  const unknown = offlineAnswer('화성 날씨 어때?', demo, now);
  assert.equal(unknown.url, '');
});
