const D=require('./lib2.js'),assert=require('assert'),cp=require('child_process'),fs=require('fs'),os=require('os'),path=require('path');
let HAS_SA=true;try{cp.execSync('command -v systemd-analyze',{shell:'/bin/bash',stdio:'ignore'})}catch(e){HAS_SA=false;console.log('note: systemd-analyze not found, skipping that cross-check')}
const sh=(c)=>cp.execSync(c,{shell:'/bin/bash'}).toString().trim();
// umask vs real shell
for(const u of ['022','027','077','002','007','000','037','0022','026']){
  const t=fs.mkdtempSync(path.join(os.tmpdir(),'u-'));
  const r=sh(`cd ${t}; umask ${u}; touch f; mkdir d; stat -c '%a' f d | tr '\\n' ' '`).split(' ');
  const x=D.umask(u); assert.strictEqual(x.file,r[0].padStart(3,'0'),'file '+u); assert.strictEqual(x.dir,r[1].padStart(3,'0'),'dir '+u);
}
assert(D.umask('0888').error&&D.umask('').error&&D.umask('22').error&&D.umask('abc').error);
assert.strictEqual(D.umaskForDirMode('755').umask,'022');assert.strictEqual(D.umaskForDirMode('750').umask,'027');
// chmod symbolic vs real chmod
const cases=[['644','u+x'],['755','go-w'],['000','a=rx'],['644','u+x,g+w,o-r'],['777','go='],['640','a+r'],['600','g=u'.replace('g=u','g+r')],['755','u+s'],['755','g+s'],['755','+t'],['4755','u-s'],['644','a+X'],['755','a-x'],['700','go+rx'],['2755','g-s'],['1777','o-t'],['644','u=rwx,go=rx']];
for(const [cur,ex] of cases){
  const t=fs.mkdtempSync(path.join(os.tmpdir(),'c-'));const f=t+'/f';fs.writeFileSync(f,'');
  sh(`chmod ${cur} ${f}`);sh(`chmod ${ex} ${f}`);
  const real=sh(`stat -c %a ${f}`);const mine=D.chmodApply(cur,ex).octal;
  assert.strictEqual(parseInt(mine,8),parseInt(real,8),`${cur} ${ex}: mine ${mine} real ${real}`);
}
for(const bad of ['u+q','x','u+rwx;','','u=rwx,,g+x']) assert(D.chmodApply('644',bad).error,bad);
assert(D.chmodApply('999','u+x').error);
// systemd calendar vs systemd-analyze
const specs=[{kind:'everyMinutes',n:15},{kind:'hourly'},{kind:'daily',time:'02:30'},{kind:'weekly',days:['Fri','Mon'],time:'9:05'},{kind:'monthly',day:1,time:'00:00'},{kind:'monthly',day:31,time:'23:59'}];
for(const s of specs){s.command='/usr/bin/true';const r=D.timerSpec(s);assert(!r.error,JSON.stringify(r));
  if(!HAS_SA)continue;
  const out=sh(`systemd-analyze calendar '${r.onCalendar}' 2>&1`);assert(/Next elapse|Normalized form/.test(out)&&!/Failed/.test(out),r.onCalendar+' => '+out);}
assert.strictEqual(D.timerSpec({kind:'weekly',days:['Fri','Mon'],time:'9:05',command:'x'}).onCalendar,'Mon,Fri *-*-* 09:05:00');
for(const bad of [{kind:'everyMinutes',n:0},{kind:'everyMinutes',n:60},{kind:'daily',time:'25:00'},{kind:'weekly',days:[],time:'01:00'},{kind:'monthly',day:32,time:'01:00'},{kind:'daily',time:'01:00',command:''},{kind:'daily',time:'01:00',command:'a\nb'},{kind:'daily',time:'01:00',command:'x',name:'bad name'},{kind:'zzz'}]) assert(D.timerSpec(Object.assign({command:'x'},bad)).error,JSON.stringify(bad));
// k8s quantities
assert.strictEqual(D.parseCpu('500m').milli,500);assert.strictEqual(D.parseCpu('0.5').milli,500);assert.strictEqual(D.parseCpu('2').milli,2000);assert.strictEqual(D.parseCpu('0.1').milli,100);
assert(D.parseCpu('1x').error&&D.parseCpu('-1').error&&D.parseCpu('0').milli===0);
assert.strictEqual(D.parseMem('1Gi').bytes,1073741824);assert.strictEqual(D.parseMem('512Mi').bytes,536870912);assert.strictEqual(D.parseMem('1G').bytes,1e9);assert.strictEqual(D.parseMem('129e6').bytes,129e6);assert.strictEqual(D.parseMem('128974848').bytes,128974848);assert.strictEqual(D.parseMem('1.5Gi').bytes,1610612736);
assert(D.parseMem('400m').warning);assert(D.parseMem('1gb').error&&D.parseMem('Mi').error);
let k=D.k8sResources({cpuReq:'250m',memReq:'256Mi',cpuLim:'500m',memLim:'512Mi',replicas:6,nodeCpu:'4',nodeMem:'16Gi',reservedCpu:'200m',reservedMem:'1Gi'});
assert.strictEqual(k.total.cpuReq,'1500m');assert.strictEqual(k.total.memReq,'1536Mi');assert.strictEqual(k.total.cpuLim,'3');assert.strictEqual(k.total.memLim,'3Gi');
assert.strictEqual(k.node.perNode,15);assert.strictEqual(k.node.limitedBy,'CPU');assert.strictEqual(k.node.nodesNeeded,1);
assert(/cpu: "250m"/.test(k.yaml)&&/memory: "256Mi"/.test(k.yaml));
assert(D.k8sResources({cpuReq:'1',memReq:'1Gi',cpuLim:'500m',replicas:1}).warnings.length===1);
assert(D.k8sResources({cpuReq:'1',memReq:'1Gi',replicas:0}).error&&D.k8sResources({cpuReq:'1',memReq:'1Gi',replicas:1.5}).error);
assert(D.k8sResources({cpuReq:'1',memReq:'1Gi',replicas:1,nodeCpu:'1',nodeMem:'1Gi',reservedCpu:'2'}).error);
assert.strictEqual(D.k8sResources({cpuReq:'2',memReq:'1Gi',replicas:3,nodeCpu:'1',nodeMem:'8Gi'}).node.fits,false);
// regex
let r=D.regexTest('(\\d+)-(?<w>[a-z]+)','g','12-ab 7-cd');assert.strictEqual(r.count,2);assert.strictEqual(r.matches[1].named.w,'cd');assert.deepStrictEqual(r.matches[0].groups,['12','ab']);
assert.strictEqual(D.regexTest('a','','aaa').count,1);assert.strictEqual(D.regexTest('a*','g','baa').count,3);
assert(D.regexTest('(','g','x').error&&D.regexTest('a','gg','x').error&&D.regexTest('a','z','x').error);
assert.strictEqual(D.regexTest('','g','abc').count,4);
console.log('test2 ok');
