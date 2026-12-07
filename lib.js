// Pure logic, used by pages (window.DT) and by node tests.
(function (root) {
  function ipToInt(s) {
    const p = String(s).trim().split('.');
    if (p.length !== 4) return null;
    let n = 0;
    for (const x of p) {
      if (!/^\d{1,3}$/.test(x)) return null;
      const v = Number(x);
      if (v > 255) return null;
      n = n * 256 + v;
    }
    return n;
  }
  function intToIp(n) {
    return [Math.floor(n / 16777216) % 256, Math.floor(n / 65536) % 256, Math.floor(n / 256) % 256, n % 256].join('.');
  }
  function cidr(input) {
    const m = String(input).trim().match(/^(\d+\.\d+\.\d+\.\d+)\s*\/\s*(\d{1,2})$/);
    if (!m) return { error: 'Use the form 192.168.1.10/24' };
    const ip = ipToInt(m[1]);
    const len = Number(m[2]);
    if (ip === null || len > 32) return { error: 'Invalid address or prefix length' };
    const size = Math.pow(2, 32 - len);
    const network = Math.floor(ip / size) * size;
    const broadcast = network + size - 1;
    const mask = len === 0 ? 0 : 4294967296 - size;
    let first, last, hosts;
    if (len === 32) { first = last = network; hosts = 1; }
    else if (len === 31) { first = network; last = broadcast; hosts = 2; }
    else { first = network + 1; last = broadcast - 1; hosts = size - 2; }
    return {
      network: intToIp(network), broadcast: intToIp(broadcast), netmask: intToIp(mask),
      wildcard: intToIp(4294967295 - mask), first: intToIp(first), last: intToIp(last),
      hosts: hosts, total: size, prefix: len
    };
  }
  // chmod
  function chmodFromOctal(s) {
    if (!/^[0-7]{3,4}$/.test(s)) return { error: 'Use 3 or 4 octal digits, like 755' };
    const d = s.length === 4 ? s : '0' + s;
    const sp = Number(d[0]);
    const who = [Number(d[1]), Number(d[2]), Number(d[3])];
    const chars = who.map((v, i) => {
      let r = (v & 4 ? 'r' : '-') + (v & 2 ? 'w' : '-') + (v & 1 ? 'x' : '-');
      if (i === 0 && sp & 4) r = r.slice(0, 2) + (v & 1 ? 's' : 'S');
      if (i === 1 && sp & 2) r = r.slice(0, 2) + (v & 1 ? 's' : 'S');
      if (i === 2 && sp & 1) r = r.slice(0, 2) + (v & 1 ? 't' : 'T');
      return r;
    });
    return { octal: d, symbolic: chars.join(''), command: 'chmod ' + s + ' file' };
  }
  function chmodFromSymbolic(s) {
    if (!/^[r-][w-][xsS-][r-][w-][xsS-][r-][w-][xtT-]$/.test(s)) return { error: 'Use 9 characters, like rwxr-xr-x' };
    const tri = (t, i) => {
      let v = 0, sp = 0;
      if (t[0] === 'r') v += 4;
      if (t[1] === 'w') v += 2;
      if (t[2] === 'x' || t[2] === 's' || t[2] === 't') v += 1;
      if (t[2] === 's' || t[2] === 'S') sp = i === 0 ? 4 : 2;
      if (t[2] === 't' || t[2] === 'T') sp = 1;
      return [v, sp];
    };
    const a = tri(s.slice(0, 3), 0), b = tri(s.slice(3, 6), 1), c = tri(s.slice(6, 9), 2);
    const sgid = (s[5] === 's' || s[5] === 'S') ? 2 : 0;
    const sticky = (s[8] === 't' || s[8] === 'T') ? 1 : 0;
    const suid = (s[2] === 's' || s[2] === 'S') ? 4 : 0;
    const sp = suid + sgid + sticky;
    const o = String(a[0]) + b[0] + c[0];
    return { octal: sp ? String(sp) + o : o };
  }
  // cron: 5 fields, supports *, lists, ranges, steps, names
  const MONTHS = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
  const DAYS = ['sun','mon','tue','wed','thu','fri','sat'];
  function parseField(txt, min, max, names) {
    const out = new Set();
    for (const part of txt.toLowerCase().split(',')) {
      const m = part.match(/^(\*|[a-z0-9]+(?:-[a-z0-9]+)?)(?:\/(\d+))?$/);
      if (!m) return null;
      const step = m[2] ? Number(m[2]) : 1;
      if (step < 1) return null;
      let lo, hi;
      const val = (t) => {
        if (names && names.indexOf(t) >= 0) return names.indexOf(t) + (names === MONTHS ? 1 : 0);
        return /^\d+$/.test(t) ? Number(t) : NaN;
      };
      if (m[1] === '*') { lo = min; hi = max; }
      else if (m[1].includes('-')) { const [a, b] = m[1].split('-'); lo = val(a); hi = val(b); }
      else { lo = val(m[1]); hi = m[2] ? max : lo; }
      if (isNaN(lo) || isNaN(hi)) return null;
      // day-of-week 7 is Sunday (same as 0); the loop below maps 7 to 0, so a lone 7 must stay 7
      if (lo < min || hi > (names === DAYS ? 7 : max) || lo > hi) return null;
      for (let i = lo; i <= hi; i += step) out.add(names === DAYS && i === 7 ? 0 : i);
    }
    return out;
  }
  function parseCron(expr) {
    const f = String(expr).trim().split(/\s+/);
    if (f.length !== 5) return { error: 'Need 5 fields: minute hour day-of-month month day-of-week' };
    const min = parseField(f[0], 0, 59), hr = parseField(f[1], 0, 23), dom = parseField(f[2], 1, 31),
      mon = parseField(f[3], 1, 12, MONTHS), dow = parseField(f[4], 0, 6, DAYS);
    if (!min || !hr || !dom || !mon || !dow) return { error: 'Invalid value in one of the fields' };
    return { min, hr, dom, mon, dow, domStar: f[2].startsWith('*'), dowStar: f[4].startsWith('*') };
  }
  // Offset (ms) of an IANA time zone at an instant: local wall clock minus UTC.
  function tzOffsetMs(ms, tz) {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
    const p = {}; for (const x of f.formatToParts(new Date(ms))) p[x.type] = Number(x.value);
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
  }
  function offLabel(o) { const a = Math.abs(o) / 60000; return (o < 0 ? '-' : '+') + String(Math.floor(a / 60)).padStart(2, '0') + ':' + String(a % 60).padStart(2, '0'); }
  // next run times, standard (Vixie/POSIX) cron: if both dom and dow are restricted, either matches.
  // Without tz the schedule is read in UTC. With an IANA tz the fields are matched against that zone's wall clock:
  // a wall time that does not exist (DST gap) is reported as skipped, and one that happens twice (DST overlap) is listed once, at its first occurrence.
  function nextRuns(expr, fromMs, count, tz) {
    const c = parseCron(expr);
    if (c.error) return c;
    const useTz = tz && tz !== 'UTC';
    if (useTz) { try { tzOffsetMs(fromMs, tz); } catch (e) { return { error: 'Unknown time zone' }; } }
    const runs = [];
    const startWall = fromMs + (useTz ? tzOffsetMs(fromMs, tz) : 0);
    let t = Math.floor(startWall / 60000) * 60000 + 60000;
    const limit = t + 30 * 366 * 86400000; // search horizon: 30 years (covers 29 Feb on a given weekday)
    const fmt = (w) => new Date(w).toISOString().replace('T', ' ').slice(0, 16);
    while (runs.length < count && t < limit) {
      const d = new Date(t);
      if (!c.mon.has(d.getUTCMonth() + 1)) { t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); continue; }
      const domOk = c.dom.has(d.getUTCDate()), dowOk = c.dow.has(d.getUTCDay());
      const dayOk = (c.domStar || c.dowStar) ? (domOk && dowOk) : (domOk || dowOk);
      if (!dayOk) { t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1); continue; }
      if (!c.hr.has(d.getUTCHours())) { t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours() + 1); continue; }
      if (!c.min.has(d.getUTCMinutes())) { t += 60000; continue; }
      if (!useTz) runs.push(fmt(t) + ' UTC');
      else {
        // instants whose local wall time equals t: try the offsets in force around that day
        const offs = new Set([tzOffsetMs(t - 86400000, tz), tzOffsetMs(t + 86400000, tz)]);
        const hits = [...offs].map((o) => t - o).filter((i) => i > fromMs - 1 && i + tzOffsetMs(i, tz) === t).sort((x, y) => x - y);
        const all = [...offs].map((o) => t - o).filter((i) => i + tzOffsetMs(i, tz) === t);
        if (all.length === 0) runs.push(fmt(t) + ' skipped (this local time does not exist: DST gap)');
        else if (hits.length) runs.push(fmt(t) + ' ' + offLabel(t - hits[0]) + (all.length > 1 ? ' (happens twice: DST overlap, first occurrence)' : ''));
      }
      t += 60000;
    }
    return { runs };
  }

  // --- encoders ---
  function b64encode(str) {
    const bytes = new TextEncoder().encode(str); let bin = '';
    bytes.forEach(b => bin += String.fromCharCode(b));
    return btoa(bin);
  }
  function b64decode(s) {
    try {
      const clean = String(s).replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
      if (!/^[A-Za-z0-9+/]*={0,2}$/.test(clean) || clean.length % 4 === 1) return { error: 'Not valid Base64' };
      const bin = atob(clean + '==='.slice((clean.length + 3) % 4));
      const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
      return { text: new TextDecoder('utf-8', { fatal: true }).decode(bytes) };
    } catch (e) { return { error: 'Not valid Base64 text (UTF-8)' }; }
  }
  function urlEncode(s) { return encodeURIComponent(s); }
  function urlDecode(s) { try { return { text: decodeURIComponent(s.replace(/\+/g, ' ')) }; } catch (e) { return { error: 'Malformed percent-encoding' }; } }
  function jwtDecode(tok) {
    const p = String(tok).trim().split('.');
    if (p.length !== 3) return { error: 'A JWT has 3 parts separated by dots' };
    const out = {};
    for (const [i, k] of [[0, 'header'], [1, 'payload']]) {
      const d = b64decode(p[i]);
      if (d.error) return { error: 'Part ' + (i + 1) + ' is not valid Base64URL' };
      try { out[k] = JSON.parse(d.text); } catch (e) { return { error: 'Part ' + (i + 1) + ' is not valid JSON' }; }
    }
    out.times = {};
    if (out.payload && typeof out.payload === 'object') for (const k of ['exp', 'iat', 'nbf']) {
      const v = out.payload[k];
      const d = typeof v === 'number' ? new Date(v * 1000) : null;
      if (d && !isNaN(d)) out.times[k] = d.toISOString(); // numbers outside the JS date range are left as raw numbers
    }
    return out;
  }
  // split a CIDR block into subnets with a longer prefix
  function splitCidr(input, newPrefix, limit) {
    const c = cidr(input);
    if (c.error) return c;
    const np = Number(newPrefix);
    if (!Number.isInteger(np) || np < c.prefix || np > 32) return { error: 'New prefix must be between ' + c.prefix + ' and 32' };
    const count = Math.pow(2, np - c.prefix);
    const step = Math.pow(2, 32 - np);
    const base = ipToInt(c.network);
    const subs = [];
    for (let i = 0; i < Math.min(count, limit || 256); i++) subs.push(intToIp(base + i * step) + '/' + np);
    return { count, subnets: subs, truncated: count > subs.length };
  }
  const api = { b64encode, b64decode, urlEncode, urlDecode, jwtDecode, splitCidr, ipToInt, intToIp, cidr, chmodFromOctal, chmodFromSymbolic, parseCron, nextRuns };
  if (typeof module !== 'undefined') module.exports = api; else root.DT = api;
})(typeof window !== 'undefined' ? window : this);
