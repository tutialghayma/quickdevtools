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
      const m = c.match(/^([ugoa]*)([-+=])([rwxXst]*)$/);
      if (!m) return { error: 'Cannot read "' + c + '". Use forms like u+x, go-w, a=rx' };
      let who = m[1] || 'a'; if (who.includes('a')) who = 'ugo';
      let bits = 0, special = 0;
      for (const ch of m[3]) {
        if (ch === 'r') bits |= 4; else if (ch === 'w') bits |= 2; else if (ch === 'x') bits |= 1;
        else if (ch === 'X') { if (mode & 0o111) bits |= 1; }
        else if (ch === 's') { if (who.includes('u')) special |= 0o4000; if (who.includes('g')) special |= 0o2000; }
        else if (ch === 't') special |= 0o1000;
      }
      let mask = 0, val = 0;
      if (who.includes('u')) { mask |= 0o700; val |= bits << 6; }
      if (who.includes('g')) { mask |= 0o070; val |= bits << 3; }
      if (who.includes('o')) { mask |= 0o007; val |= bits; }
      if (m[2] === '+') mode |= val | special;
      else if (m[2] === '-') mode &= ~(val | special);
      else { mode = (mode & ~mask) | val; if (special) mode |= special; }
    }
    return { octal: mode.toString(8).padStart(mode > 0o777 ? 4 : 3, '0') };
  }
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  function timerSpec(o) {
    const pad = (n) => String(n).padStart(2, '0');
    const hhmm = (t) => { const m = String(t).match(/^(\d{1,2}):(\d{2})$/); if (!m || +m[1] > 23 || +m[2] > 59) return null; return pad(+m[1]) + ':' + m[2] + ':00'; };
    let cal;
    if (o.kind === 'everyMinutes') {
      const n = Number(o.n); if (!Number.isInteger(n) || n < 1 || n > 59) return { error: 'Minutes must be 1 to 59' };
      cal = '*:0/' + n;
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
    } else return { error: 'Unknown schedule kind' };
    const name = String(o.name || 'myjob').trim();
    if (!/^[a-zA-Z0-9_.@-]+$/.test(name)) return { error: 'Name may use letters, digits and _ . @ -' };
    const cmd = String(o.command || '').trim();
    if (!cmd || /[\n\r]/.test(cmd)) return { error: 'Enter one command line' };
    const persistent = o.persistent !== false;
    const service = '[Unit]\nDescription=' + name + '\n\n[Service]\nType=oneshot\nExecStart=' + cmd + '\n';
    const timer = '[Unit]\nDescription=Run ' + name + ' on a schedule\n\n[Timer]\nOnCalendar=' + cal + '\n' + (persistent ? 'Persistent=true\n' : '') + '\n[Install]\nWantedBy=timers.target\n';
    return { onCalendar: cal, service, timer, name, enable: 'sudo systemctl daemon-reload && sudo systemctl enable --now ' + name + '.timer' };
  }
  const BIN = { Ki: 1024, Mi: 1024 ** 2, Gi: 1024 ** 3, Ti: 1024 ** 4, Pi: 1024 ** 5, Ei: 1024 ** 6 };
  const DEC = { k: 1e3, M: 1e6, G: 1e9, T: 1e12, P: 1e15, E: 1e18 };
  function parseCpu(s) {
    s = String(s).trim();
    let m = s.match(/^(\d+)m$/); if (m) return { milli: Number(m[1]) };
    m = s.match(/^(\d+(?:\.\d+)?)$/); if (m) { const v = Math.round(parseFloat(m[1]) * 1000); if (v < 1) return { error: 'CPU below 1m is not allowed' }; return { milli: v }; }
    return { error: 'CPU must look like 500m, 0.5 or 2' };
  }
  function parseMem(s) {
    s = String(s).trim();
    let m = s.match(/^(\d+(?:\.\d+)?)(Ki|Mi|Gi|Ti|Pi|Ei)$/); if (m) return { bytes: Math.round(parseFloat(m[1]) * BIN[m[2]]) };
    m = s.match(/^(\d+(?:\.\d+)?)([kMGTPE])$/); if (m) return { bytes: Math.round(parseFloat(m[1]) * DEC[m[2]]) };
    m = s.match(/^(\d+)m$/); if (m) return { bytes: Number(m[1]) / 1000, warning: '"m" on memory means milli-bytes (1000m = 1 byte). You probably meant Mi.' };
    m = s.match(/^(\d+(?:\.\d+)?)[eE](\d+)$/); if (m) return { bytes: parseFloat(m[1]) * Math.pow(10, Number(m[2])) };
    m = s.match(/^(\d+)$/); if (m) return { bytes: Number(m[1]) };
    return { error: 'Memory must look like 512Mi, 1Gi, 500M or a byte count' };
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
      const byCpu = Math.floor(ac / cr.milli), byMem = Math.floor(am / mr.bytes);
      const per = Math.min(byCpu, byMem);
      out.node = { perNode: per, limitedBy: byCpu < byMem ? 'CPU' : byMem < byCpu ? 'memory' : 'both', nodesNeeded: per >= 1 ? Math.ceil(n / per) : null, fits: per >= 1 };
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
      if (m[0] === '') re.lastIndex++;
      if (!global) break;
    }
    return { matches: out, count: out.length, truncated: out.length >= max };
  }
  const api = { umask, umaskForDirMode, chmodApply, timerSpec, parseCpu, parseMem, fmtMem, fmtCpu, k8sResources, regexTest };
  if (typeof module !== 'undefined') module.exports = api; else root.DT2 = api;
})(typeof window !== 'undefined' ? window : this);
