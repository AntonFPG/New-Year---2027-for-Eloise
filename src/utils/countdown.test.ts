import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAnniversaryCountdown,
  calculateMarriageTenure,
  formatOrdinal,
  padTwo,
  parseDateOnly,
} from './countdown';

test('parseDateOnly accepts valid YYYY-MM-DD and rejects malformed or impossible dates', () => {
  assert.deepEqual(parseDateOnly('2021-06-14'), { year: 2021, month: 6, day: 14 });
  assert.equal(parseDateOnly('2021-02-30'), null);
  assert.equal(parseDateOnly('06/14/2021'), null);
  assert.equal(parseDateOnly(''), null);
});

test('calculateAnniversaryCountdown rolls over to next year when date already passed', () => {
  const now = new Date(2026, 11, 24, 12, 0, 0); // Dec 24, 2026
  const result = calculateAnniversaryCountdown('2021-06-14', 2021, now);
  assert.equal(result.isToday, false);
  assert.equal(result.nextAnniversaryDate.getFullYear(), 2027);
  assert.equal(result.nextAnniversaryDate.getMonth(), 5); // June (0-indexed)
  assert.equal(result.nextAnniversaryDate.getDate(), 14);
  assert.equal(result.upcomingAnniversaryNumber, 6);
  assert.ok(result.days >= 170 && result.days <= 173);
});

test('calculateAnniversaryCountdown targets same year when date is still ahead', () => {
  const now = new Date(2026, 11, 24, 12, 0, 0); // Dec 24, 2026
  const result = calculateAnniversaryCountdown('2021-12-31', 2021, now);
  assert.equal(result.isToday, false);
  assert.equal(result.nextAnniversaryDate.getFullYear(), 2026);
  assert.equal(result.days, 6);
  assert.equal(result.hours, 12);
  assert.equal(result.upcomingAnniversaryNumber, 5);
});

test('calculateAnniversaryCountdown detects anniversary day itself', () => {
  const now = new Date(2026, 5, 14, 15, 30, 0); // June 14, 2026
  const result = calculateAnniversaryCountdown('2021-06-14', 2021, now);
  assert.equal(result.isToday, true);
  assert.equal(result.days, 0);
  assert.equal(result.hours, 0);
  assert.equal(result.upcomingAnniversaryNumber, 5);
});

test('calculateMarriageTenure computes completed years and total days together', () => {
  const now = new Date(2026, 11, 24, 12, 0, 0);
  const tenure = calculateMarriageTenure('2021-06-14', 2021, now);
  assert.equal(tenure.yearsCompleted, 5);
  assert.ok(tenure.totalDaysTogether > 2000);
});

test('formatOrdinal and padTwo format values cleanly', () => {
  assert.equal(formatOrdinal(1), '1st');
  assert.equal(formatOrdinal(2), '2nd');
  assert.equal(formatOrdinal(3), '3rd');
  assert.equal(formatOrdinal(4), '4th');
  assert.equal(formatOrdinal(11), '11th');
  assert.equal(formatOrdinal(21), '21st');
  assert.equal(padTwo(5), '05');
  assert.equal(padTwo(14), '14');
});
