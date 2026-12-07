// Independent-reference tests for cron. Expected values come from separate Python programs
// (a day-by-day Vixie-rule oracle, and zoneinfo for time zones), recorded as fixtures.
const test = require('node:test');
const assert = require('node:assert');
const L = require('./lib.js');

test('cron (UTC): 300 cases vs independent oracle incl. leap years, Sunday 0/7, DOM/DOW rule, impossible dates', () => {
  for (const [expr, from, runs] of require('./cron-oracle.json')) {
    const r = L.nextRuns(expr, from, runs.length);
    assert.deepStrictEqual(r.runs, runs, expr + ' from ' + new Date(from).toISOString());
  }
});

test('cron with time zone: DST gap and overlap windows vs Python zoneinfo (10 zones, every 2027 transition)', () => {
  for (const c of require('./tz-oracle.json')) {
    const r = L.nextRuns(c.expr, c.from, c.runs.length, c.tz);
    assert.deepStrictEqual(r.runs, c.runs, c.tz + ' ' + new Date(c.from).toISOString());
  }
});

test('cron edge cases', () => {
  const from = Date.UTC(2027, 0, 1);
  assert.deepStrictEqual(L.nextRuns('0 0 30 2 *', from, 3).runs, []);       // impossible date
  assert.deepStrictEqual(L.nextRuns('0 0 29 2 *', from, 2).runs, ['2028-02-29 00:00 UTC', '2032-02-29 00:00 UTC']); // leap years
  assert.deepStrictEqual(L.nextRuns('0 0 * * 7', from, 1).runs, L.nextRuns('0 0 * * 0', from, 1).runs);
  assert.ok(L.nextRuns('0 0 * * 8', from, 1).error);
  assert.ok(L.nextRuns('* * * *', from, 1).error);
  assert.ok(L.nextRuns('0 0 * * * *', from, 1).error);                      // 6 fields (seconds) not supported
  assert.ok(L.nextRuns('0 0 L * *', from, 1).error);
  assert.ok(L.nextRuns('@daily', from, 1).error);
  assert.ok(L.nextRuns('0 0 * * *', from, 1, 'Not/AZone').error);
  assert.ok(L.nextRuns('*/0 * * * *', from, 1).error);
  assert.ok(L.nextRuns('x'.repeat(100000), from, 1).error);                 // huge input is rejected quickly
  assert.strictEqual(L.nextRuns('* * * * *', from, 10000).runs.length, 10000);
});
