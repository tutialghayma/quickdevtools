// Ceph usable capacity: hand-computed worked examples, error cases, and property tests.
const { test } = require('node:test'); const assert = require('assert');
const D2 = require('./lib2.js');
const close = (a, b) => Math.abs(a - b) < 0.01;

test('worked example: 3 hosts x 10 OSDs x 12 TB, size=3, lose 1 host', () => {
  const r = D2.ceph({ osds: 30, osdSize: 12, unit: 'TB', hosts: 3, protection: '3', failHosts: 1, nearfull: 0.85 });
  assert.ok(!r.error, r.error);
  assert.ok(close(r.rawTiB, 327.42), 'raw ' + r.rawTiB);
  assert.ok(close(r.redundancy, 3));
  assert.ok(close(r.idealUsableTiB, 109.14), 'ideal ' + r.idealUsableTiB);
  assert.ok(close(r.rawAfterLossTiB, 218.28), 'rawAfter ' + r.rawAfterLossTiB);
  assert.ok(close(r.safeUsableTiB, 61.85), 'safe ' + r.safeUsableTiB);
  assert.ok(close(r.warnTiB, 92.77) && close(r.throttleTiB, 98.23) && close(r.stopTiB, 103.68), 'ladder');
  assert.equal(r.protectionLabel, 'size=3');
});

test('worked example: same hardware, EC 8+3', () => {
  const r = D2.ceph({ osds: 30, osdSize: 12, unit: 'TB', hosts: 3, protection: '8+3', failHosts: 1, nearfull: 0.85 });
  assert.ok(!r.error, r.error);
  assert.ok(close(r.redundancy, 11 / 8));
  assert.ok(close(r.safeUsableTiB, 134.94), 'safe ' + r.safeUsableTiB);
  assert.equal(r.protectionLabel, 'EC 8+3');
  assert.ok(r.notes.some(n => /needs at least 11 hosts/.test(n)), 'warns k+m > hosts');
});

test('TiB input skips the TB conversion', () => {
  const a = D2.ceph({ osds: 10, osdSize: 10, unit: 'TiB', hosts: 2, protection: '2', failHosts: 0 });
  assert.ok(!a.error, a.error);
  assert.ok(close(a.rawTiB, 100));
  assert.ok(close(a.safeUsableTiB, 100 * 0.85 / 2), 'no reserve when failHosts=0: ' + a.safeUsableTiB);
  const b = D2.ceph({ osds: 10, osdSize: 10, unit: 'TB', hosts: 2, protection: '2', failHosts: 0 });
  assert.ok(b.rawTiB < a.rawTiB, 'TB is less than TiB');
});

test('defaults: failHosts=1, nearfull=0.85, unit TB, protection 3', () => {
  const r = D2.ceph({ osds: 9, osdSize: 4, hosts: 3 });
  assert.ok(!r.error, r.error);
  assert.ok(close(r.redundancy, 3) && close(r.safeUsableTiB, (r.rawTiB - r.rawTiB / 3) * 0.85 / 3));
});

test('error cases', () => {
  assert.ok(D2.ceph({ osds: 0, osdSize: 4, hosts: 1, protection: '3' }).error);
  assert.ok(D2.ceph({ osds: 3.5, osdSize: 4, hosts: 1, protection: '3' }).error);
  assert.ok(D2.ceph({ osds: 3, osdSize: -1, hosts: 1, protection: '3' }).error);
  assert.ok(D2.ceph({ osds: 3, osdSize: 4, unit: 'GB', hosts: 1, protection: '3' }).error);
  assert.ok(D2.ceph({ osds: 3, osdSize: 4, hosts: 0, protection: '3' }).error);
  assert.ok(D2.ceph({ osds: 3, osdSize: 4, hosts: 5, protection: '3' }).error);
  assert.ok(D2.ceph({ osds: 3, osdSize: 4, hosts: 3, failHosts: 3, protection: '3' }).error);
  assert.ok(D2.ceph({ osds: 3, osdSize: 4, hosts: 3, failHosts: -1, protection: '3' }).error);
  assert.ok(D2.ceph({ osds: 3, osdSize: 4, hosts: 3, nearfull: 0.96, protection: '3' }).error);
  assert.ok(D2.ceph({ osds: 3, osdSize: 4, hosts: 3, nearfull: 0, protection: '3' }).error);
  assert.ok(D2.ceph({ osds: 3, osdSize: 4, hosts: 3, protection: '5' }).error);
  assert.ok(D2.ceph({ osds: 3, osdSize: 4, hosts: 3, protection: '1+1' }).error);
  assert.ok(D2.ceph({ osds: 3, osdSize: 4, hosts: 3, protection: '4+0' }).error);
  assert.ok(D2.ceph({ osds: 3, osdSize: 4, hosts: 3, protection: 'abc' }).error);
});

test('notes: size=2 risk, size > hosts, uneven spread, recovery window', () => {
  const r2 = D2.ceph({ osds: 8, osdSize: 4, hosts: 2, protection: '2', failHosts: 1 });
  assert.ok(r2.notes.some(n => /size=2 keeps only two copies/.test(n)));
  const r4 = D2.ceph({ osds: 6, osdSize: 4, hosts: 2, protection: '4', failHosts: 1 });
  assert.ok(r4.notes.some(n => /needs at least 4 hosts/.test(n)));
  const uneven = D2.ceph({ osds: 7, osdSize: 4, hosts: 3, protection: '3', failHosts: 1 });
  assert.ok(uneven.notes.some(n => /do not divide evenly/.test(n)));
  assert.ok(r2.notes.some(n => /before recovery finishes/.test(n)));
});

test('properties: monotonicity and bounds', () => {
  const base = { osds: 30, osdSize: 12, unit: 'TB', hosts: 5, protection: '3', failHosts: 1, nearfull: 0.85 };
  const safe = (o) => D2.ceph(o).safeUsableTiB;
  assert.ok(safe({ ...base, osds: 60 }) > safe(base), 'more OSDs');
  assert.ok(safe({ ...base, osdSize: 24 }) > safe(base), 'bigger OSDs');
  assert.ok(safe({ ...base, hosts: 10 }) > safe(base), 'more hosts, same reserve count');
  assert.ok(safe({ ...base, failHosts: 2 }) < safe(base), 'bigger reserve');
  assert.ok(safe({ ...base, protection: '4' }) < safe(base), 'more copies');
  assert.ok(safe({ ...base, protection: '8+3' }) > safe(base), 'EC 8+3 beats size=3');
  assert.ok(safe({ ...base, protection: '8+4' }) < safe({ ...base, protection: '8+3' }), 'larger m');
  assert.ok(safe({ ...base, nearfull: 0.8 }) < safe(base), 'lower nearfull target');
  const r = D2.ceph(base);
  assert.ok(r.safeUsableTiB <= r.idealUsableTiB * 0.85, 'safe never exceeds ideal at nearfull');
  assert.ok(r.warnTiB < r.throttleTiB && r.throttleTiB < r.stopTiB, 'ladder ordered');
});
