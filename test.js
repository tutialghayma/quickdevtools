const DT = require('./lib.js'); const assert = require('assert');
let c = DT.cidr('192.168.1.10/24');
assert.deepStrictEqual([c.network,c.broadcast,c.netmask,c.wildcard,c.first,c.last,c.hosts],['192.168.1.0','192.168.1.255','255.255.255.0','0.0.0.255','192.168.1.1','192.168.1.254',254]);
c = DT.cidr('10.0.0.5/8'); assert.deepStrictEqual([c.network,c.broadcast,c.netmask,c.hosts],['10.0.0.0','10.255.255.255','255.0.0.0',16777214]);
c = DT.cidr('172.16.5.4/30'); assert.deepStrictEqual([c.network,c.first,c.last,c.broadcast,c.hosts],['172.16.5.4','172.16.5.5','172.16.5.6','172.16.5.7',2]);
c = DT.cidr('1.2.3.4/32'); assert.strictEqual(c.hosts,1); assert.strictEqual(c.network,'1.2.3.4');
c = DT.cidr('1.2.3.4/31'); assert.strictEqual(c.hosts,2);
c = DT.cidr('200.1.1.1/0'); assert.deepStrictEqual([c.network,c.broadcast,c.netmask,c.total],['0.0.0.0','255.255.255.255','0.0.0.0',4294967296]);
c = DT.cidr('192.168.0.1/20'); assert.deepStrictEqual([c.network,c.broadcast,c.netmask],['192.168.0.0','192.168.15.255','255.255.240.0']);
assert(DT.cidr('300.1.1.1/24').error); assert(DT.cidr('1.2.3.4/33').error); assert(DT.cidr('abc').error);
assert.strictEqual(DT.chmodFromOctal('755').symbolic,'rwxr-xr-x');
assert.strictEqual(DT.chmodFromOctal('644').symbolic,'rw-r--r--');
assert.strictEqual(DT.chmodFromOctal('4755').symbolic,'rwsr-xr-x');
assert.strictEqual(DT.chmodFromOctal('1777').symbolic,'rwxrwxrwt');
assert.strictEqual(DT.chmodFromOctal('2640').symbolic,'rw-r-S---');
assert.strictEqual(DT.chmodFromOctal('4644').symbolic,'rwSr--r--');
assert(DT.chmodFromOctal('789').error);
for (const o of ['755','644','600','4755','1777','2640','4644','000','777','0755']) {
  const r = DT.chmodFromOctal(o); const back = DT.chmodFromSymbolic(r.symbolic).octal;
  const p=x=>x.padStart(4,'0'); assert.strictEqual(p(back), p(o), o+' '+r.symbolic+' '+back);
}
const from = Date.UTC(2026,11,7,14,3);
assert.deepStrictEqual(DT.nextRuns('*/15 * * * *',from,3).runs,['2026-12-07 14:15 UTC','2026-12-07 14:30 UTC','2026-12-07 14:45 UTC']);
assert.deepStrictEqual(DT.nextRuns('0 9 * * 1-5',from,3).runs,['2026-12-08 09:00 UTC','2026-12-09 09:00 UTC','2026-12-10 09:00 UTC']);
assert.deepStrictEqual(DT.nextRuns('30 2 1 * *',from,2).runs,['2027-01-01 02:30 UTC','2027-02-01 02:30 UTC']);
// dom OR dow semantics: 15th or Mondays
assert.deepStrictEqual(DT.nextRuns('0 0 15 * 1',from,3).runs,['2026-12-14 00:00 UTC','2026-12-15 00:00 UTC','2026-12-21 00:00 UTC']);
assert.deepStrictEqual(DT.nextRuns('0 0 29 2 *',from,1).runs,['2028-02-29 00:00 UTC']);
assert.deepStrictEqual(DT.nextRuns('0 12 * jan,mar sun',from,2).runs,['2027-01-03 12:00 UTC','2027-01-10 12:00 UTC']);
assert(DT.nextRuns('61 * * * *',from,1).error); assert(DT.nextRuns('* * * *',from,1).error);

assert.strictEqual(DT.b64encode('hello'),'aGVsbG8=');
assert.strictEqual(DT.b64decode('aGVsbG8=').text,'hello');
assert.strictEqual(DT.b64decode(DT.b64encode('مرحبا 👋')).text,'مرحبا 👋');
assert.strictEqual(DT.b64decode('aGVsbG8').text,'hello');
assert(DT.b64decode('a$b').error); assert(DT.b64decode('/w==').error);
assert.strictEqual(DT.urlEncode('a b&c=d/é'),'a%20b%26c%3Dd%2F%C3%A9');
assert.strictEqual(DT.urlDecode('a%20b+c').text,'a b c'); assert(DT.urlDecode('%E0%A4%A').error);
const jwt='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
let j=DT.jwtDecode(jwt); assert.strictEqual(j.header.alg,'HS256'); assert.strictEqual(j.payload.name,'John Doe'); assert.strictEqual(j.times.iat,'2018-01-18T01:30:22.000Z');
assert(DT.jwtDecode('a.b').error); assert(DT.jwtDecode('e30.zzz.sig').error);
let s=DT.splitCidr('10.0.0.0/24',26); assert.deepStrictEqual(s.subnets,['10.0.0.0/26','10.0.0.64/26','10.0.0.128/26','10.0.0.192/26']); assert.strictEqual(s.count,4);
s=DT.splitCidr('10.0.5.7/16',17); assert.deepStrictEqual(s.subnets,['10.0.0.0/17','10.0.128.0/17']);
assert(DT.splitCidr('10.0.0.0/24',23).error); assert(DT.splitCidr('10.0.0.0/24',33).error);
s=DT.splitCidr('10.0.0.0/8',24,5); assert.strictEqual(s.count,65536); assert(s.truncated); assert.strictEqual(s.subnets.length,5);
console.log('all tests pass');
