// Ceph usable capacity: hand-computed worked examples, placement/restore feasibility, error cases, property tests.
const { test } = require('node:test'); const assert = require('assert');
const D2 = require('./lib2.js');
const close = (a, b) => Math.abs(a - b) < 0.01;

test('worked example: 5 hosts x 6 OSDs x 12 TB, size=3, lose 1 host', () => {
  const r = D2.ceph({ osds: 30, osdSize: 12, unit: 'TB', hosts: 5, protection: '3', failHosts: 1, nearfull: 0.85 });
  assert.ok(!r.error && !r.placementError && !r.restoreError, JSON.stringify(r));
  assert.ok(close(r.rawTiB, 327.42), 'raw ' + r.rawTiB);
  assert.ok(close(r.redundancy, 3) && r.domains === 3);
  assert.ok(close(r.idealUsableTiB, 109.14), 'ideal ' + r.idealUsableTiB);
  assert.ok(close(r.rawAfterLossTiB, 261.93), 'rawAfter ' + r.rawAfterLossTiB);
  assert.ok(close(r.safeUsableTiB, 74.21), 'safe ' + r.safeUsableTiB);
  assert.ok(close(r.warnTiB, 92.77) && close(r.throttleTiB, 98.23) && close(r.stopTiB, 103.68), 'ladder');
  assert.equal(r.protectionLabel, 'size=3');
});

test('worked example: same hardware, EC 2+1', () => {
  const r = D2.ceph({ osds: 30, osdSize: 12, unit: 'TB', hosts: 5, protection: '2+1', failHosts: 1, nearfull: 0.85 });
  assert.ok(!r.error && !r.placementError && !r.restoreError, JSON.stringify(r));
  assert.ok(close(r.redundancy, 1.5) && r.domains === 3);
  assert.ok(close(r.safeUsableTiB, 148.43), 'safe ' + r.safeUsableTiB);
  assert.equal(r.protectionLabel, 'EC 2+1');
});

test('restore infeasible: 3 hosts, size=3, lose 1 -> degraded, no safe number', () => {
  const r = D2.ceph({ osds: 30, osdSize: 12, unit: 'TB', hosts: 3, protection: '3', failHosts: 1, nearfull: 0.85 });
  assert.ok(!r.error && !r.placementError, JSON.stringify(r));
  assert.ok(r.restoreError && /Cannot restore protection/.test(r.restoreError) && /only 2 survive/.test(r.restoreError));
  assert.equal(r.safeUsableTiB, undefined, 'no safe capacity when protection cannot be restored');
  assert.ok(close(r.rawTiB, 327.42) && close(r.warnTiB, 92.77), 'ladder still shown');
});

test('restore feasible: 4 hosts, size=3, lose 1 -> safe number present', () => {
  const r = D2.ceph({ osds: 12, osdSize: 4, unit: 'TB', hosts: 4, protection: '3', failHosts: 1 });
  assert.ok(!r.error && !r.placementError && !r.restoreError, JSON.stringify(r));
  const raw = 12 * 4 * 1e12 / Math.pow(2, 40);
  assert.ok(close(r.safeUsableTiB, (raw - raw / 4) * 0.85 / 3), 'safe ' + r.safeUsableTiB);
});

test('placement infeasible: 3 hosts, EC 8+3 -> cannot place at all', () => {
  const r = D2.ceph({ osds: 30, osdSize: 12, unit: 'TB', hosts: 3, protection: '8+3', failHosts: 1 });
  assert.ok(!r.error, JSON.stringify(r));
  assert.ok(r.placementError && /needs 11 hosts/.test(r.placementError) && /cluster has 3/.test(r.placementError));
  assert.equal(r.restoreError, undefined);
  assert.equal(r.safeUsableTiB, undefined);
  const r2 = D2.ceph({ osds: 6, osdSize: 4, hosts: 2, protection: '4', failHosts: 0 });
  assert.ok(r2.placementError && /needs 4 hosts/.test(r2.placementError));
});

test('TiB input skips the TB conversion; failHosts=0 removes the reserve', () => {
  const a = D2.ceph({ osds: 10, osdSize: 10, unit: 'TiB', hosts: 2, protection: '2', failHosts: 0 });
  assert.ok(!a.error && !a.placementError && !a.restoreError, JSON.stringify(a));
  assert.ok(close(a.rawTiB, 100));
  assert.ok(close(a.safeUsableTiB, 100 * 0.85 / 2), 'no reserve when failHosts=0: ' + a.safeUsableTiB);
  const b = D2.ceph({ osds: 10, osdSize: 10, unit: 'TB', hosts: 2, protection: '2', failHosts: 0 });
  assert.ok(b.rawTiB < a.rawTiB, 'TB is less than TiB');
});

test('defaults: failHosts=1, nearfull=0.85, unit TB, protection 3', () => {
  const r = D2.ceph({ osds: 12, osdSize: 4, hosts: 4 });
  assert.ok(!r.error && !r.placementError && !r.restoreError, JSON.stringify(r));
  assert.ok(close(r.redundancy, 3) && close(r.safeUsableTiB, (r.rawTiB - r.rawTiB / 4) * 0.85 / 3));
});

test('error cases', () => {
  assert.ok(D2.ceph({ osds: 0, osdSize: 4, hosts: 1, protection: '3' }).error);
  assert.ok(D2.ceph({ osds: 3.5, osdSize: 4, hosts: 1, protection: '3' }).error);
  assert.ok(D2.ceph({ osds: 3, osdSize: 4, hosts: 1, protection: '3' }).error);
  assert.ok(D2.ceph({ osds: 3, osdSize: 4, unit: 'GB', hosts: 1, protection: '3' }).error);
  assert.ok(D2.ceph({ osds: 3, osdSize: 4, hosts: 0, protection: '3' }).error);
  assert.ok(D2.ceph({ osds: 3, osdSize: 4, hosts: 5, protection: '3' }).error);
  assert.ok(D2.ceph({ osds: 3, osdSize: 4, hosts: 3, failHosts: 3, protection: '3' }).error);
  assert.ok(D2.ceph({ osds: 3, osdSize: 4, hosts: 3, failHosts: -1, protection: '3' }).error);
  assert.ok(D2.ceph({ osds: 12, osdSize: 4, hosts: 4, nearfull: 0.96, protection: '3' }).error);
  assert.ok(D2.ceph({ osds: 12, osdSize: 4, hosts: 4, nearfull: 0, protection: '3' }).error);
  assert.ok(D2.ceph({ osds: 12, osdSize: 4, hosts: 4, protection: '5' }).error);
  assert.ok(D2.ceph({ osds: 12, osdSize: 4, hosts: 4, protection: '1+1' }).error);
  assert.ok(D2.ceph({ osds: 12, osdSize: 4, hosts: 4, protection: '4+0' }).error);
  assert.ok(D2.ceph({ osds: 12, osdSize: 4, hosts: 4, protection: 'abc' }).error);
});

test('notes: size=2 risk, uneven spread, recovery window, estimates caveat', () => {
  const r2 = D2.ceph({ osds: 8, osdSize: 4, hosts: 2, protection: '2', failHosts: 0 });
  assert.ok(r2.notes.some(n => /size=2 keeps only two copies/.test(n)));
  const uneven = D2.ceph({ osds: 7, osdSize: 4, hosts: 3, protection: '3', failHosts: 0 });
  assert.ok(uneven.notes.some(n => /do not divide evenly/.test(n)));
  const rec = D2.ceph({ osds: 8, osdSize: 4, hosts: 4, protection: '3', failHosts: 1 });
  assert.ok(rec.notes.some(n => /before recovery finishes/.test(n)));
  assert.ok(rec.notes.some(n => /balanced-distribution estimates/.test(n)), 'estimates caveat present');
});

test('properties: monotonicity and bounds on feasible configs', () => {
  const base = { osds: 30, osdSize: 12, unit: 'TB', hosts: 5, protection: '3', failHosts: 1, nearfull: 0.85 };
  const safe = (o) => D2.ceph(o).safeUsableTiB;
  assert.ok(safe({ ...base, osds: 60 }) > safe(base), 'more OSDs');
  assert.ok(safe({ ...base, osdSize: 24 }) > safe(base), 'bigger OSDs');
  assert.ok(safe({ ...base, hosts: 10 }) > safe(base), 'more hosts, same reserve count');
  assert.ok(safe({ ...base, failHosts: 2 }) < safe(base), 'bigger reserve');
  assert.ok(safe({ ...base, protection: '4' }) < safe(base), 'more copies');
  assert.ok(safe({ ...base, protection: '2+1' }) > safe(base), 'EC 2+1 beats size=3');
  assert.ok(safe({ ...base, hosts: 10, protection: '4+3' }) < safe({ ...base, hosts: 10, protection: '4+2' }), 'larger m costs capacity at the same k');
  assert.ok(safe({ ...base, nearfull: 0.8 }) < safe(base), 'lower nearfull target');
  const r = D2.ceph(base);
  assert.ok(r.safeUsableTiB <= r.idealUsableTiB * 0.85, 'safe never exceeds ideal at nearfull');
  assert.ok(r.warnTiB < r.throttleTiB && r.throttleTiB < r.stopTiB, 'ladder ordered');
});
