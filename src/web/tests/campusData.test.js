import test from 'node:test';
import assert from 'node:assert/strict';
import campus from '../../api/data/campus.json' with { type: 'json' };
import { formatDay, formatRange, latestNotices, todayInSeoul, upcomingEvents } from '../src/campusData.js';

const events = campus.schedule.events;

test('campus today switches at midnight in Seoul', () => {
  assert.equal(todayInSeoul(new Date('2026-12-01T14:59:00Z')), '2026-12-01');
  assert.equal(todayInSeoul(new Date('2026-12-01T15:00:00Z')), '2026-12-02');
});

test('dates show the Korean weekday', () => {
  assert.equal(formatDay('2026-12-15'), '12.15(화)');
  assert.equal(formatRange('2026-12-28', '2027-01-18'), '12.28(월) ~ 1.18(월)');
  assert.equal(formatRange('2026-12-25', '2026-12-25'), '12.25(금)');
});

test('upcoming events on 2026-12-02 group the makeup days', () => {
  assert.deepEqual(upcomingEvents(events, '2026-12-02'), [
    { start: '2026-12-08', end: '2026-12-14', title: '지정보강일 6일', ongoing: false },
    { start: '2026-12-15', end: '2026-12-21', title: '기말시험', ongoing: false },
    { start: '2026-12-22', end: '2026-12-22', title: '동계방학 시작일', ongoing: false },
    { start: '2026-12-25', end: '2026-12-25', title: '성탄절', ongoing: false },
    { start: '2026-12-28', end: '2027-01-18', title: '동계계절수업', ongoing: false },
  ]);
});

test('running events are flagged and single events keep their details', () => {
  const rows = upcomingEvents(events, '2026-12-16', 2);
  assert.deepEqual(rows[0], { start: '2026-12-15', end: '2026-12-21', title: '기말시험', ongoing: true });
  const june = upcomingEvents(events, '2026-06-19', 3).map((row) => row.title);
  assert.deepEqual(june, ['기말시험', '기말시험(미래융합대학)', '하계방학 시작일']);
  assert.deepEqual(upcomingEvents(events, '2027-03-01'), []);
});

test('latest notices skip pinned posts and sort newest first', () => {
  const scholarship = campus.notices.find((board) => board.board === '장학');
  const latest = latestNotices(scholarship.items);
  assert.equal(latest.length, 5);
  assert.ok(latest.every((item) => !item.pinned));
  assert.match(latest[0].title, /청년창업농장학금/);
  assert.deepEqual(
    latest.map((item) => item.date),
    latest.map((item) => item.date).toSorted().reverse(),
  );
});
