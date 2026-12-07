import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDay, formatRange, latestNotices, todayInSeoul, upcomingEvents } from '../src/campusData.js';

test('campus today switches at midnight in Seoul', () => {
  assert.equal(todayInSeoul(new Date('2026-12-01T14:59:00Z')), '2026-12-01');
  assert.equal(todayInSeoul(new Date('2026-12-01T15:00:00Z')), '2026-12-02');
});

test('dates show the Korean weekday', () => {
  assert.equal(formatDay('2026-12-15'), '12.15(화)');
  assert.equal(formatRange('2026-12-28', '2027-01-18'), '12.28(월) ~ 1.18(월)');
  assert.equal(formatRange('2026-12-25', '2026-12-25'), '12.25(금)');
});

const events = [
  { start: '2026-12-08', end: '2026-12-08', title: '보강(월)' },
  { start: '2026-12-09', end: '2026-12-09', title: '보강(화)' },
  { start: '2026-12-15', end: '2026-12-21', title: '시험' },
  { start: '2026-12-22', end: '2026-12-22', title: '종강' },
];

test('consecutive days are grouped, ranges and distinct single events keep their titles', () => {
  assert.deepEqual(upcomingEvents(events, '2026-12-02'), [
    { start: '2026-12-08', end: '2026-12-09', title: '보강 2일', ongoing: false },
    { start: '2026-12-15', end: '2026-12-21', title: '시험', ongoing: false },
    { start: '2026-12-22', end: '2026-12-22', title: '종강', ongoing: false },
  ]);
});

test('completed events drop out and running events are flagged', () => {
  assert.deepEqual(upcomingEvents(events, '2026-12-16', 1), [
    { start: '2026-12-15', end: '2026-12-21', title: '시험', ongoing: true },
  ]);
  assert.deepEqual(upcomingEvents(events, '2027-01-01'), []);
});

test('notices skip pinned posts and apply the limit after sorting by date', () => {
  const items = [
    { title: '지난 공지', date: '2026-11-01' },
    { title: '고정 공지', date: '2026-12-05', pinned: true },
    { title: '최근 공지', date: '2026-12-02' },
  ];
  assert.deepEqual(latestNotices(items, 1), [items[2]]);
});
