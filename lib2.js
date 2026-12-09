// More pure logic: umask, chmod symbolic clauses, systemd timers, Kubernetes quantities, regex testing.
(function (root) {
  function permStr(n) { return (n & 4 ? 'r' : '-') + (n & 2 ? 'w' : '-') + (n & 1 ? 'x' : '-'); }
  function umask(input) {
    const s = String(input).trim();
    if (!/^[0-7]{3,4}$/.test(s)) return { error: 'Use 3 or 4 octal digits, for example 022' };
    const m = parseInt(s, 8) & 0o777;
    const f = 0o666 & ~m, d = 0o777 & ~m;
    const o3 = (n) => n.toString(8).padStart(3, '0');
    const sym = (n) => permStr((n >> 6) & 7) + permStr((n >> 3) & 7) + permStr(n & 7);
    const mk = (n) => 'u=' + permStr((n >> 6) & 7).replace(/-/g, '') + ',g=' + permStr((n >> 3) & 7).replace(/-/g, '') + ',o=' + permStr(n & 7).replace(/-/g, '');
    return { umask: o3(m), file: o3(f), dir: o3(d), fileSym: sym(f), dirSym: sym(d), symbolicUmask: mk(0o777 & ~m) };
  }
  function umaskForDirMode(mode) {
    if (!/^[0-7]{3}$/.test(String(mode))) return { error: 'Use 3 octal digits, for example 755' };
    return { umask: (0o777 & ~parseInt(mode, 8)).toString(8).padStart(3, '0') };
  }
  function chmodApply(current, expr) {
    if (!/^[0-7]{3,4}$/.test(String(current))) return { error: 'Current mode must be 3 or 4 octal digits' };
    let mode = parseInt(current, 8);
    for (const c of String(expr).trim().split(',')) {
      const m = c.match(/^([ugoa]*)([-+=])([rwxXst]*|[ugo])$/);
      if (!m) return { error: 'Cannot read "' + c + '". Use forms like u+x, go-w, a=rx' };
      let who = m[1] || 'a'; if (who.includes('a')) who = 'ugo';
      let bits = 0, special = 0;
      if (/^[ugo]$/.test(m[3])) bits = (mode >> ({ u: 6, g: 3, o: 0 }[m[3]])) & 7;
      else for (const ch of m[3]) {
        if (ch === 'r') bits |= 4; else if (ch === 'w') bits |= 2; else if (ch === 'x') bits |= 1;
        else if (ch === 'X') { if (mode & 0o111) bits |= 1; }
        else if (ch === 's') { if (who.includes('u')) special |= 0o4000; if (who.includes('g')) special |= 0o2000; }
        else if (ch === 't') { if (who.includes('o')) special |= 0o1000; }
      }
      let mask = 0, val = 0;
      if (who.includes('u')) { mask |= 0o700; val |= bits << 6; }
      if (who.includes('g')) { mask |= 0o070; val |= bits << 3; }
      if (who.includes('o')) { mask |= 0o007; val |= bits; }
      if (m[2] === '+') mode |= val | special;
      else if (m[2] === '-') mode &= ~(val | special);
      else {
        // GNU chmod: '=' also clears setuid (u), setgid (g) and sticky (o) for the classes it names
        let clr = mask; if (who.includes('u')) clr |= 0o4000; if (who.includes('g')) clr |= 0o2000; if (who.includes('o')) clr |= 0o1000;
        mode = (mode & ~clr) | val | special;
      }
    }
    return { octal: mode.toString(8).padStart(mode > 0o777 ? 4 : 3, '0') };
  }
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  function timerSpec(o) {
    const pad = (n) => String(n).padStart(2, '0');
    const hhmm = (t) => { const m = String(t).match(/^(\d{1,2}):(\d{2})$/); if (!m || +m[1] > 23 || +m[2] > 59) return null; return pad(+m[1]) + ':' + m[2] + ':00'; };
    let cal; const warnings = [];
    if (o.kind === 'everyMinutes') {
      const n = Number(o.n); if (!Number.isInteger(n) || n < 1 || n > 59) return { error: 'Minutes must be 1 to 59' };
      cal = '*:0/' + n;
      if (60 % n) warnings.push('Every ' + n + ' minutes does not divide an hour evenly. systemd restarts the count at each full hour, so the gap before :00 is shorter. For an exact interval use OnUnitActiveSec=' + n + 'min in the timer instead.');
    } else if (o.kind === 'hourly') cal = 'hourly';
    else if (o.kind === 'daily') { const t = hhmm(o.time); if (!t) return { error: 'Time must look like 02:30' }; cal = '*-*-* ' + t; }
    else if (o.kind === 'weekly') {
      const t = hhmm(o.time); if (!t) return { error: 'Time must look like 02:30' };
      const ds = (o.days || []).filter((d) => DAYS.includes(d)); if (!ds.length) return { error: 'Pick at least one day' };
      ds.sort((a, b) => DAYS.indexOf(a) - DAYS.indexOf(b));
      cal = ds.join(',') + ' *-*-* ' + t;
    } else if (o.kind === 'monthly') {
      const d = Number(o.day); if (!Number.isInteger(d) || d < 1 || d > 31) return { error: 'Day must be 1 to 31' };
      const t = hhmm(o.time); if (!t) return { error: 'Time must look like 02:30' };
      cal = '*-*-' + pad(d) + ' ' + t;
      if (d > 28) warnings.push('Day ' + d + ' does not exist in every month (February, and some months for 31). systemd skips those months.');
    } else return { error: 'Unknown schedule kind' };
    const name = String(o.name || 'myjob').trim();
    if (!/^[a-zA-Z0-9_.@-]+$/.test(name)) return { error: 'Name may use letters, digits and _ . @ -' };
    const cmd = String(o.command || '').trim();
    if (!cmd || /[\n\r]/.test(cmd)) return { error: 'Enter one command line' };
    const persistent = o.persistent !== false;
    const service = '[Unit]\nDescription=' + name + '\n\n[Service]\nType=oneshot\nExecStart=' + cmd + '\n';
    const timer = '[Unit]\nDescription=Run ' + name + ' on a schedule\n\n[Timer]\nOnCalendar=' + cal + '\n' + (persistent ? 'Persistent=true\n' : '') + '\n[Install]\nWantedBy=timers.target\n';
    return { onCalendar: cal, warnings, service, timer, name, enable: 'sudo systemctl daemon-reload && sudo systemctl enable --now ' + name + '.timer' };
  }
  const BIN = { Ki: 1024, Mi: 1024 ** 2, Gi: 1024 ** 3, Ti: 1024 ** 4, Pi: 1024 ** 5, Ei: 1024 ** 6 };
  const DEC = { k: 1e3, M: 1e6, G: 1e9, T: 1e12, P: 1e15, E: 1e18 };
  function parseCpu(s) {
    s = String(s).trim();
    // Kubernetes quantity: decimal number with m, u, n, k, M, G, T, P, E or an exponent. Fractions of a millicore round up.
    const m = s.match(/^(\d+\.?\d*|\.\d+)(?:([munkMGTPE])|[eE](\d+))?$/);
    if (!m) return { error: 'CPU must look like 500m, 0.5 or 2' };
    const SUF = { m: 1e-3, u: 1e-6, n: 1e-9, k: 1e3, M: 1e6, G: 1e9, T: 1e12, P: 1e15, E: 1e18 };
    const cores = parseFloat(m[1]) * (m[2] ? SUF[m[2]] : m[3] ? Math.pow(10, Number(m[3])) : 1);
    return { milli: Math.ceil(+(cores * 1e3).toFixed(6)) };
  }
  function parseMem(s) {
    s = String(s).trim();
    const m = s.match(/^(\d+\.?\d*|\.\d+)(Ki|Mi|Gi|Ti|Pi|Ei|[kMGTPE]|m|[eE]\d+)?$/);
    if (!m) return { error: 'Memory must look like 512Mi, 1Gi, 500M or a byte count' };
    const n = parseFloat(m[1]), u = m[2];
    if (u === 'm') return { bytes: Math.ceil(n / 1000), warning: '"m" on memory means milli-bytes (1000m = 1 byte). You probably meant Mi.' };
    const mult = !u ? 1 : BIN[u] || DEC[u] || Math.pow(10, Number(u.slice(1)));
    return { bytes: Math.ceil(+(n * mult).toPrecision(15)) };
  }
  function fmtMem(b) {
    for (const u of ['Ei', 'Pi', 'Ti', 'Gi', 'Mi', 'Ki']) if (b >= BIN[u] && b % BIN[u] === 0) return (b / BIN[u]) + u;
    if (b >= BIN.Gi) return (b / BIN.Gi).toFixed(2) + 'Gi'; if (b >= BIN.Mi) return (b / BIN.Mi).toFixed(1) + 'Mi';
    return String(b);
  }
  function fmtCpu(m) { return m % 1000 === 0 ? String(m / 1000) : m + 'm'; }
  function k8sResources(p) {
    const cr = parseCpu(p.cpuReq), mr = parseMem(p.memReq);
    const cl = p.cpuLim ? parseCpu(p.cpuLim) : null, ml = p.memLim ? parseMem(p.memLim) : null;
    for (const r of [cr, mr, cl, ml]) if (r && r.error) return { error: r.error };
    const n = Number(p.replicas); if (!Number.isInteger(n) || n < 1 || n > 100000) return { error: 'Replicas must be a whole number from 1 to 100000' };
    const warnings = [mr.warning, ml && ml.warning].filter(Boolean);
    if (cl && cl.milli < cr.milli) warnings.push('CPU limit is below the CPU request. Kubernetes rejects this.');
    if (ml && ml.bytes < mr.bytes) warnings.push('Memory limit is below the memory request. Kubernetes rejects this.');
    const out = { total: { cpuReqMilli: cr.milli * n, memReqBytes: mr.bytes * n }, warnings };
    out.total.cpuReq = fmtCpu(out.total.cpuReqMilli); out.total.memReq = fmtMem(out.total.memReqBytes);
    if (cl) out.total.cpuLim = fmtCpu(cl.milli * n);
    if (ml) out.total.memLim = fmtMem(ml.bytes * n);
    if (p.nodeCpu && p.nodeMem) {
      const nc = parseCpu(p.nodeCpu), nm = parseMem(p.nodeMem), rc = parseCpu(p.reservedCpu || '0m'), rm = parseMem(p.reservedMem || '0');
      for (const r of [nc, nm, rc, rm]) if (r.error) return { error: r.error };
      const ac = nc.milli - rc.milli, am = nm.bytes - rm.bytes;
      if (ac <= 0 || am <= 0) return { error: 'Reserved resources are larger than the node' };
      // A request of 0 does not limit scheduling. The kubelet also caps pods per node (default 110).
      const maxPods = p.maxPods === undefined || p.maxPods === '' ? 110 : Number(p.maxPods);
      if (!Number.isInteger(maxPods) || maxPods < 1) return { error: 'Max pods per node must be a whole number of 1 or more' };
      const byCpu = cr.milli > 0 ? Math.floor(ac / cr.milli) : Infinity, byMem = mr.bytes > 0 ? Math.floor(am / mr.bytes) : Infinity;
      const per = Math.min(byCpu, byMem, maxPods);
      out.node = { perNode: per, limitedBy: per === maxPods && maxPods < Math.min(byCpu, byMem) ? 'max pods' : byCpu < byMem ? 'CPU' : byMem < byCpu ? 'memory' : 'both', nodesNeeded: per >= 1 ? Math.ceil(n / per) : null, fits: per >= 1 };
      out.warnings.push('Pods per node counts this workload only. DaemonSets and other pods on the node use part of the allocatable resources too.');
    }
    out.yaml = 'resources:\n  requests:\n    cpu: "' + fmtCpu(cr.milli) + '"\n    memory: "' + fmtMem(mr.bytes) + '"\n' + ((cl || ml) ? '  limits:\n' + (cl ? '    cpu: "' + fmtCpu(cl.milli) + '"\n' : '') + (ml ? '    memory: "' + fmtMem(ml.bytes) + '"\n' : '') : '');
    return out;
  }
  function regexTest(pattern, flags, text, limit) {
    flags = flags || '';
    if (!/^[dgimsuvy]*$/.test(flags) || new Set(flags).size !== flags.length) return { error: 'Flags may be d g i m s u v y, each once' };
    const global = flags.includes('g');
    let re; try { re = new RegExp(pattern, global ? flags : flags + 'g'); } catch (e) { return { error: e.message }; }
    const out = []; let m; const max = limit || 200;
    while ((m = re.exec(text)) !== null && out.length < max) {
      out.push({ index: m.index, match: m[0], groups: m.slice(1), named: m.groups ? Object.assign({}, m.groups) : null });
      if (m[0] === '') { // advance past an empty match; by a whole code point in unicode mode (as String.prototype.matchAll does)
        const cp = (flags.includes('u') || flags.includes('v')) ? text.codePointAt(re.lastIndex) : 0;
        re.lastIndex += cp > 0xffff ? 2 : 1;
      }
      if (!global) break;
    }
    return { matches: out, count: out.length, truncated: out.length >= max };
  }
  // Ceph usable capacity. Sources: docs.ceph.com mon config ref (full ratio default 0.95,
  // nearfull 0.85, backfillfull 0.90) and the documented capacity-planning method.
  function ceph(o) {
    const num = (v) => { const n = Number(String(v).trim()); return Number.isFinite(n) ? n : NaN; };
    const osds = num(o.osds), size = num(o.osdSize), hosts = num(o.hosts);
    const fail = o.failHosts === undefined || String(o.failHosts).trim() === '' ? 1 : num(o.failHosts);
    const nf = o.nearfull === undefined || String(o.nearfull).trim() === '' ? 0.85 : num(o.nearfull);
    if (!Number.isInteger(osds) || osds < 1) return { error: 'Number of OSDs must be a whole number, 1 or more' };
    if (!(size > 0)) return { error: 'OSD size must be a positive number' };
    const unit = String(o.unit || 'TB').trim();
    if (unit !== 'TB' && unit !== 'TiB') return { error: 'Unit must be TB or TiB' };
    if (!Number.isInteger(hosts) || hosts < 1) return { error: 'Number of hosts must be a whole number, 1 or more' };
    if (hosts > osds) return { error: 'Hosts cannot exceed OSDs (assume at least one OSD per host)' };
    if (!Number.isInteger(fail) || fail < 0 || fail >= hosts) return { error: 'Hosts to lose must be a whole number from 0 to hosts - 1' };
    if (!(nf > 0 && nf <= 0.95)) return { error: 'Nearfull ratio must be above 0 and at most 0.95 (the Ceph full ratio)' };
    let f, label, domains; const notes = [];
    const p = String(o.protection || '3').trim();
    const ec = p.match(/^(\d{1,2})\+(\d{1,2})$/);
    if (ec) {
      const k = +ec[1], m = +ec[2];
      if (k < 2) return { error: 'Erasure coding k must be 2 or more' };
      if (m < 1) return { error: 'Erasure coding m must be 1 or more (m=0 gives no redundancy)' };
      f = (k + m) / k; label = 'EC ' + k + '+' + m; domains = k + m;
    } else if (/^\d$/.test(p)) {
      const r = +p;
      if (r < 2 || r > 4) return { error: 'Replication size must be 2, 3 or 4. For erasure coding write k+m, for example 8+3' };
      f = r; label = 'size=' + r; domains = r;
      if (r === 2) notes.push('size=2 keeps only two copies: one more failure during recovery can lose data. Ceph recommends size=3.');
    } else return { error: 'Data protection must be a replication size (2, 3 or 4) or erasure coding as k+m, for example 8+3' };
    const osdTiB = unit === 'TB' ? size * 1e12 / Math.pow(2, 40) : size;
    const raw = osds * osdTiB, rawPerHost = raw / hosts, rawAfter = raw - fail * rawPerHost;
    const ideal = raw / f, survivors = hosts - fail;
    const out = { rawTiB: raw, rawPerHostTiB: rawPerHost, redundancy: f, protectionLabel: label, domains, idealUsableTiB: ideal, rawAfterLossTiB: rawAfter, warnTiB: raw * 0.85 / f, throttleTiB: raw * 0.90 / f, stopTiB: raw * 0.95 / f, notes };
    if (domains > hosts) {
      out.placementError = 'Cannot place: ' + label + ' puts every ' + (ec ? 'chunk of a stripe' : 'copy') + ' on a different host (failure domain host), so it needs ' + domains + ' hosts, but the cluster has ' + hosts + '. Add hosts or choose a smaller ' + (ec ? 'k+m' : 'size') + '.';
      return out;
    }
    if (fail > 0 && domains > survivors) {
      out.restoreError = 'Cannot restore protection after losing ' + fail + (fail > 1 ? ' hosts' : ' host') + ': ' + label + ' needs ' + domains + ' distinct hosts, but only ' + survivors + ' survive. Placement groups stay degraded: data keeps being served from the surviving copies, but lost copies cannot be re-created until hosts are replaced. Until then the limit is the fullness ladder below.';
      return out;
    }
    if (osds % hosts) notes.push('OSDs do not divide evenly across hosts; results assume an even spread and are approximate.');
    if (fail > 0) notes.push('The reserve assumes the lost hosts\' share of data is re-protected onto the survivors. If another host fails before recovery finishes, data can be lost.');
    notes.push('All numbers are balanced-distribution estimates (even CRUSH placement and balancer), not per-OSD guarantees.');
    out.safeUsableTiB = rawAfter * nf / f;
    return out;
  }
  const api = { umask, umaskForDirMode, chmodApply, timerSpec, parseCpu, parseMem, fmtMem, fmtCpu, k8sResources, regexTest, ceph };
  if (typeof module !== 'undefined') module.exports = api; else root.DT2 = api;
})(typeof window !== 'undefined' ? window : this);
