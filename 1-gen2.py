import os, shutil, json, datetime
BASE = open("base.txt").read().strip() if os.path.exists("base.txt") else "https://quickdevtools.pages.dev"
# Public Google Search Console verification token, served in the homepage meta tag. Not a secret.
GSC = 'ebzvJrRhVVE5wV5-t95sNMy3z9kopw-cObmZwYgHPnA'
REPO = "https://github.com/tutialghayma/quickdevtools"
TODAY = datetime.date.today().isoformat()
BRAND = "QuickDevTools"

CSS = """
:root{--bg:#f7f8fa;--card:#fff;--fg:#15181e;--mut:#5a6270;--bd:#d9dde4;--ac:#0b6bcb;--acfg:#fff;--ok:#0a7d3b;--er:#b3261e;--code:#eef1f5}
:root[data-theme=dark]{--bg:#0f1217;--card:#181c23;--fg:#e8ebf0;--mut:#9aa4b2;--bd:#2c333d;--ac:#5aa9ff;--acfg:#08111c;--ok:#4cd07d;--er:#ff8a80;--code:#222834}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.65 system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans Arabic",sans-serif}
a{color:var(--ac)}header{background:var(--card);border-bottom:1px solid var(--bd)}
.w{max-width:960px;margin:0 auto;padding:0 16px}
.f3{flex:3 1 260px}
.top{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;padding:10px 16px}
.logo{font-weight:800;font-size:1.15rem;text-decoration:none;color:var(--fg)}.logo b{color:var(--ac)}
nav{display:flex;flex-wrap:wrap;gap:4px 14px;flex:1}nav a{color:var(--mut);text-decoration:none;font-size:.92rem;padding:4px 0}nav a:hover,nav a[aria-current]{color:var(--ac)}
.ctl{display:flex;gap:8px}.ctl button,.ctl a{background:var(--bg);color:var(--fg);border:1px solid var(--bd);border-radius:8px;padding:5px 10px;font-size:.85rem;cursor:pointer;text-decoration:none}
main{padding:20px 0 40px}h1{font-size:1.7rem;line-height:1.25;margin:.2em 0 .3em}h2{font-size:1.2rem;margin:1.6em 0 .4em}
.lead{color:var(--mut);margin-top:0}
.card{background:var(--card);border:1px solid var(--bd);border-radius:12px;padding:16px;margin:14px 0}
label{display:block;font-weight:600;font-size:.9rem;margin:12px 0 4px}
input,textarea,select{width:100%;font:inherit;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.95rem;padding:9px 10px;border:1px solid var(--bd);border-radius:8px;background:var(--bg);color:var(--fg);direction:ltr;text-align:left}
input[type=checkbox]{width:auto}textarea{min-height:110px;resize:vertical}
input:focus,textarea:focus,select:focus,button:focus-visible{outline:2px solid var(--ac);outline-offset:1px}
.row{display:flex;flex-wrap:wrap;gap:12px}.row>div{flex:1 1 150px;min-width:0}
button.b{background:var(--ac);color:var(--acfg);border:0;border-radius:8px;padding:9px 16px;font:inherit;font-weight:600;cursor:pointer;margin:10px 8px 0 0}
[dir=rtl] button.b{margin:10px 0 0 8px}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.chips button{background:var(--code);color:var(--fg);border:1px solid var(--bd);border-radius:999px;padding:4px 12px;font:inherit;font-size:.85rem;cursor:pointer;direction:ltr}
.chips button:hover{border-color:var(--ac)}
.out{position:relative;margin:10px 0}.out pre{margin:0;background:var(--code);border:1px solid var(--bd);border-radius:8px;padding:10px 70px 10px 10px;overflow:auto;direction:ltr;text-align:left;white-space:pre-wrap;word-break:break-all;font-size:.9rem}
.out .cp{position:absolute;top:6px;right:6px;background:var(--card);color:var(--fg);border:1px solid var(--bd);border-radius:6px;padding:2px 9px;font-size:.78rem;cursor:pointer}
.out .t{font-size:.8rem;color:var(--mut);margin-bottom:2px}
table{border-collapse:collapse;width:100%;direction:ltr;text-align:left;font-size:.92rem}td,th{border:1px solid var(--bd);padding:6px 9px}th{background:var(--code)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}.grid a.t{display:block;background:var(--card);border:1px solid var(--bd);border-radius:12px;padding:14px;text-decoration:none;color:var(--fg)}.grid a.t:hover{border-color:var(--ac)}.grid a.t b{display:block;color:var(--ac)}.grid a.t span{color:var(--mut);font-size:.88rem}
.err{color:var(--er);font-weight:600}.warn{color:#8a5300}:root[data-theme=dark] .warn{color:#ffb74d}.ok{color:var(--ok);font-weight:600}
code{background:var(--code);padding:1px 5px;border-radius:4px;direction:ltr;unicode-bidi:embed}
.pm td,.pm th{text-align:center}
footer{border-top:1px solid var(--bd);background:var(--card);color:var(--mut);font-size:.88rem;padding:18px 0}footer a{margin-inline-end:14px}
.sr{position:absolute;left:-9999px}
[dir=rtl] .out .cp{right:auto;left:6px}[dir=rtl] .out pre{padding:10px 10px 10px 70px}.card{overflow-x:auto}
nav{flex-basis:100%;order:3;flex-wrap:nowrap;overflow-x:auto;white-space:nowrap;padding-bottom:4px}.logo{order:1}.ctl{order:2;margin-inline-start:auto}
@media(max-width:520px){h1{font-size:1.45rem}.top{gap:6px}}
@media(min-width:900px){main:has(#nm) #o{min-height:440px}}
"""

THEME_JS = "(function(){try{var t=localStorage.getItem('qdt-theme');if(!t)t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.setAttribute('data-theme',t)}catch(e){}})()"
COMMON_JS = """function T(e,a){return document.documentElement.lang==='ar'?a:e}
function $(i){return document.getElementById(i)}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function err(el,m){el.innerHTML='<p class="err">'+esc(m)+'</p>'}
function box(title,text,id){return '<div class="out"><div class="t">'+esc(title)+'</div><pre id="'+id+'">'+esc(text)+'</pre><button class="cp" type="button" data-t="'+id+'">'+(document.documentElement.lang==='ar'?'نسخ':'Copy')+'</button></div>'}
document.addEventListener('click',function(e){var b=e.target.closest('button.cp');if(b){var t=$(b.dataset.t).textContent,ar=document.documentElement.lang==='ar';var done=function(){b.textContent=ar?'تم':'Copied';setTimeout(function(){b.textContent=ar?'نسخ':'Copy'},1200)};
 if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(done,function(){});else{var r=document.createRange();r.selectNodeContents($(b.dataset.t));var s=getSelection();s.removeAllRanges();s.addRange(r);try{document.execCommand('copy');done()}catch(x){}}}
 var c=e.target.closest('[data-set]');if(c){var f=$(c.dataset.f);f.value=c.dataset.set;f.dispatchEvent(new Event('input'));}});
var tb=document.getElementById('theme');if(tb)tb.onclick=function(){var n=document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark';document.documentElement.setAttribute('data-theme',n);try{localStorage.setItem('qdt-theme',n)}catch(e){}};
"""

# ---------------- tool definitions ----------------
CATS = {
 'net': {'en': 'Networking', 'ar': 'الشبكات'},
 'linux': {'en': 'Linux', 'ar': 'لينكس'},
 'devops': {'en': 'Kubernetes and DevOps', 'ar': 'Kubernetes وDevOps'},
 'dev': {'en': 'Developer utilities', 'ar': 'أدوات المطورين'},
}
TOOLS = ['cidr', 'split', 'chmod', 'umask', 'cron', 'systemd', 'k8s', 'yaml', 'regex', 'base64', 'jwt']
CAT = {'cidr': 'net', 'split': 'net', 'chmod': 'linux', 'umask': 'linux', 'cron': 'linux', 'systemd': 'linux', 'k8s': 'devops', 'yaml': 'devops', 'regex': 'dev', 'base64': 'dev', 'jwt': 'dev'}

def chips(field, items):
    return '<div class="chips">' + ''.join('<button type="button" data-f="%s" data-set="%s">%s</button>' % (field, v, v) for v in items) + '</div>'

def field(i, label, val, tag='input', extra=''):
    if tag == 'textarea':
        return '<label for="%s">%s</label><textarea id="%s" spellcheck="false" autocomplete="off" %s>%s</textarea>' % (i, label, i, extra, val)
    return '<label for="%s">%s</label><input id="%s" value="%s" spellcheck="false" autocomplete="off" %s>' % (i, label, i, val, extra)

L = {  # shared labels
 'en': dict(calc='Calculate', split='Split', show='Show next runs', gen='Generate', test='Test', dec='Decode', home='Home', tools='Tools', theme='Dark / light', other='العربية',
            foot='Runs in your browser. Nothing you type is sent to a server. Results are guidance: check them before using on production systems.',
            privacy='Privacy', about='About', contact='Contact', all='All tools', related='More tools', updated='Updated'),
 'ar': dict(calc='احسب', split='قسّم', show='اعرض التشغيلات القادمة', gen='ولّد', test='اختبر', dec='فك', home='الرئيسية', tools='الأدوات', theme='داكن / فاتح', other='English',
            foot='تعمل داخل متصفحك. لا يُرسل أي شيء تكتبه إلى خادم. النتائج للإرشاد، راجعها قبل استخدامها على أنظمة الإنتاج.',
            privacy='الخصوصية', about='عن الموقع', contact='تواصل', all='كل الأدوات', related='أدوات أخرى', updated='آخر تحديث'),
}

TOOL = {}
TOOL['cidr'] = {
 'en': dict(name='CIDR / subnet calculator', title='CIDR Calculator: network, broadcast, netmask, host range', desc='Free IPv4 CIDR calculator. Enter 192.168.1.10/24 to get network, broadcast, netmask, wildcard mask and usable host range. Runs in your browser.',
   form=field('i', 'IPv4 address with prefix', '192.168.1.10/24') + chips('i', ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', '10.1.2.3/30', '203.0.113.7/31']) + '<button class="b" id="b" type="button">%s</button><div id="o"></div>',
   body='<h2>How it works</h2><p>A prefix such as <code>/24</code> says how many leading bits are the network part. The network address has every host bit set to 0 and the broadcast address has every host bit set to 1. Usable hosts are the addresses in between, so a /24 has 256 addresses and 254 usable hosts.</p><h2>Special cases</h2><ul><li><code>/31</code> has 2 addresses and both are usable (point-to-point links, RFC 3021).</li><li><code>/32</code> is a single host.</li><li><code>/0</code> is the whole IPv4 space.</li></ul><h2>Private ranges (RFC 1918)</h2><table><tr><th>Range</th><th>CIDR</th></tr><tr><td>10.0.0.0 to 10.255.255.255</td><td>10.0.0.0/8</td></tr><tr><td>172.16.0.0 to 172.31.255.255</td><td>172.16.0.0/12</td></tr><tr><td>192.168.0.0 to 192.168.255.255</td><td>192.168.0.0/16</td></tr></table>'),
 'ar': dict(name='حاسبة الشبكات CIDR', title='حاسبة CIDR: عنوان الشبكة والبث والقناع ونطاق المضيفين', desc='حاسبة CIDR مجانية لـ IPv4. أدخل 192.168.1.10/24 لتحصل على عنوان الشبكة والبث والقناع والقناع العكسي ونطاق المضيفين. تعمل في متصفحك.',
   form=field('i', 'عنوان IPv4 مع البادئة', '192.168.1.10/24') + chips('i', ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', '10.1.2.3/30', '203.0.113.7/31']) + '<button class="b" id="b" type="button">%s</button><div id="o"></div>',
   body='<h2>كيف تعمل</h2><p>البادئة مثل <code>/24</code> تحدد عدد البتات الأولى التي تمثل الشبكة. عنوان الشبكة كل بتات المضيف فيه 0، وعنوان البث كل بتات المضيف فيه 1. المضيفون المتاحون هم ما بينهما، فشبكة /24 فيها 256 عنوانا و254 مضيفا متاحا.</p><h2>حالات خاصة</h2><ul><li>شبكة <code>/31</code> فيها عنوانان وكلاهما متاح (وصلات نقطة لنقطة، RFC 3021).</li><li>شبكة <code>/32</code> مضيف واحد.</li><li>شبكة <code>/0</code> كل فضاء IPv4.</li></ul><h2>النطاقات الخاصة (RFC 1918)</h2><table><tr><th>النطاق</th><th>CIDR</th></tr><tr><td>10.0.0.0 إلى 10.255.255.255</td><td>10.0.0.0/8</td></tr><tr><td>172.16.0.0 إلى 172.31.255.255</td><td>172.16.0.0/12</td></tr><tr><td>192.168.0.0 إلى 192.168.255.255</td><td>192.168.0.0/16</td></tr></table>'),
 'js': """var i=$('i');function go(){var r=DT.cidr(i.value),o=$('o');if(r.error)return err(o,r.error);
var rows=[[T('Network','الشبكة'),r.network+'/'+r.prefix],[T('Netmask','القناع'),r.netmask],[T('Wildcard','القناع العكسي'),r.wildcard],[T('Broadcast','البث'),r.broadcast],[T('First usable','أول مضيف'),r.first],[T('Last usable','آخر مضيف'),r.last],[T('Usable hosts','المضيفون المتاحون'),r.hosts.toLocaleString('en')],[T('Total addresses','كل العناوين'),r.total.toLocaleString('en')]];
o.innerHTML='<table>'+rows.map(function(x){return '<tr><th>'+x[0]+'</th><td>'+x[1]+'</td></tr>'}).join('')+'</table>'+box('CIDR',r.network+'/'+r.prefix,'c1')}
$('b').onclick=go;i.oninput=go;go();""",
}
TOOL['split'] = {
 'en': dict(name='Subnet splitter', title='Subnet Splitter: divide a CIDR block into smaller subnets', desc='Split an IPv4 CIDR block into equal smaller subnets, for example 10.0.0.0/24 into four /26 networks. Free, runs in your browser.',
   form=field('i', 'Block to split', '10.0.0.0/24') + field('p', 'New prefix length', '26', extra='inputmode="numeric"') + chips('p', ['25', '26', '27', '28', '29', '30']) + '<button class="b" id="b" type="button">%s</button><div id="o"></div>',
   body='<h2>Notes</h2><p>Each step in prefix length doubles the number of subnets and halves their size. Splitting a /24 into /26 gives 4 subnets of 64 addresses. The tool lists up to 256 subnets and shows the total count.</p><h2>Planning tip</h2><p>Cloud providers reserve a few addresses per subnet (AWS reserves 5), so do not plan for every address to be usable.</p>'),
 'ar': dict(name='تقسيم الشبكة الفرعية', title='تقسيم الشبكات: قسّم كتلة CIDR إلى شبكات أصغر', desc='قسّم كتلة IPv4 CIDR إلى شبكات فرعية متساوية، مثل تقسيم 10.0.0.0/24 إلى أربع شبكات /26. مجانية وتعمل في متصفحك.',
   form=field('i', 'الشبكة المراد تقسيمها', '10.0.0.0/24') + field('p', 'طول البادئة الجديدة', '26', extra='inputmode="numeric"') + chips('p', ['25', '26', '27', '28', '29', '30']) + '<button class="b" id="b" type="button">%s</button><div id="o"></div>',
   body='<h2>ملاحظات</h2><p>كل زيادة في طول البادئة تضاعف عدد الشبكات وتنصف حجمها. تقسيم /24 إلى /26 يعطي 4 شبكات في كل منها 64 عنوانا. تعرض الأداة حتى 256 شبكة مع العدد الكلي.</p><h2>نصيحة للتخطيط</h2><p>مزودو السحابة يحجزون بعض العناوين في كل شبكة فرعية (AWS تحجز 5)، فلا تخطط على أن كل العناوين متاحة.</p>'),
 'js': """function go(){var r=DT.splitCidr($('i').value,$('p').value,256),o=$('o');if(r.error)return err(o,r.error);
o.innerHTML='<p>'+r.count.toLocaleString('en')+T(' subnets',' شبكة فرعية')+(r.truncated?T(' (first 256 shown)',' (أول 256)'):'')+'</p>'+box(T('Subnets','الشبكات الفرعية'),r.subnets.join('\\n'),'c1')}
$('b').onclick=go;$('i').oninput=go;$('p').oninput=go;go();""",
}
TOOL['chmod'] = {
 'en': dict(name='chmod calculator', title='chmod Calculator: octal, symbolic and ready-to-copy commands', desc='Free chmod calculator. Tick permissions or type octal (755) or symbolic (u+rwx,g-w) modes. Get chmod, recursive and find commands. Handles setuid, setgid and sticky.',
   form='''<div class="card"><table class="pm"><tr><th></th><th>Read (4)</th><th>Write (2)</th><th>Execute (1)</th></tr>
<tr><th>Owner</th><td><input type="checkbox" id="u4" aria-label="Owner - Read"></td><td><input type="checkbox" id="u2" aria-label="Owner - Write"></td><td><input type="checkbox" id="u1" aria-label="Owner - Execute"></td></tr>
<tr><th>Group</th><td><input type="checkbox" id="g4" aria-label="Group - Read"></td><td><input type="checkbox" id="g2" aria-label="Group - Write"></td><td><input type="checkbox" id="g1" aria-label="Group - Execute"></td></tr>
<tr><th>Other</th><td><input type="checkbox" id="o4" aria-label="Other - Read"></td><td><input type="checkbox" id="o2" aria-label="Other - Write"></td><td><input type="checkbox" id="o1" aria-label="Other - Execute"></td></tr>
<tr><th>Special</th><td><label><input type="checkbox" id="s4"> setuid</label></td><td><label><input type="checkbox" id="s2"> setgid</label></td><td><label><input type="checkbox" id="s1"> sticky</label></td></tr></table></div>
<div class="row"><div>''' + field('i', 'Octal', '755', extra='inputmode="numeric" maxlength="4"') + '</div><div>' + field('s', 'Symbolic (ls -l)', 'rwxr-xr-x') + '</div></div>' + chips('i', ['644', '755', '600', '700', '640', '750', '664', '400', '1777', '2775', '4755']) + field('x', 'Change with symbolic clauses (like chmod): u+x,go-w', '') + '<div id="o"></div>',
   body='<h2>Common modes</h2><table><tr><th>644</th><td>rw-r--r--</td><td>regular files</td></tr><tr><th>755</th><td>rwxr-xr-x</td><td>scripts, directories</td></tr><tr><th>600</th><td>rw-------</td><td>private files, SSH private keys (ssh refuses keys readable by others)</td></tr><tr><th>700</th><td>rwx------</td><td>~/.ssh directory</td></tr><tr><th>1777</th><td>rwxrwxrwt</td><td>/tmp (sticky bit)</td></tr><tr><th>2775</th><td>rwxrwsr-x</td><td>shared project directory (setgid keeps the group)</td></tr></table><h2>Avoid chmod -R 777</h2><p>It gives everyone write access and makes files executable. Set directories and files separately with <code>find</code>, as the commands above do. For shared folders use group ownership with setgid (2775) instead.</p><h2>Symbolic clauses</h2><p>Type clauses such as <code>u+x</code>, <code>go-w</code> or <code>a=rx</code> in the last box to see the resulting mode. The result is checked against GNU chmod in our tests. See also the <a href="/umask/">umask calculator</a>.</p>'),
 'ar': dict(name='حاسبة chmod', title='حاسبة chmod: ثماني ورمزي وأوامر جاهزة للنسخ', desc='حاسبة chmod مجانية. اختر الصلاحيات أو اكتب وضعا ثمانيا (755) أو رمزيا (u+rwx,g-w) واحصل على أوامر chmod وfind. تدعم setuid وsetgid وsticky.',
   form='''<div class="card"><table class="pm"><tr><th></th><th>قراءة (4)</th><th>كتابة (2)</th><th>تنفيذ (1)</th></tr>
<tr><th>المالك</th><td><input type="checkbox" id="u4" aria-label="المالك - قراءة"></td><td><input type="checkbox" id="u2" aria-label="المالك - كتابة"></td><td><input type="checkbox" id="u1" aria-label="المالك - تنفيذ"></td></tr>
<tr><th>المجموعة</th><td><input type="checkbox" id="g4" aria-label="المجموعة - قراءة"></td><td><input type="checkbox" id="g2" aria-label="المجموعة - كتابة"></td><td><input type="checkbox" id="g1" aria-label="المجموعة - تنفيذ"></td></tr>
<tr><th>الآخرون</th><td><input type="checkbox" id="o4" aria-label="الآخرون - قراءة"></td><td><input type="checkbox" id="o2" aria-label="الآخرون - كتابة"></td><td><input type="checkbox" id="o1" aria-label="الآخرون - تنفيذ"></td></tr>
<tr><th>خاص</th><td><label><input type="checkbox" id="s4"> setuid</label></td><td><label><input type="checkbox" id="s2"> setgid</label></td><td><label><input type="checkbox" id="s1"> sticky</label></td></tr></table></div>
<div class="row"><div>''' + field('i', 'ثماني', '755', extra='inputmode="numeric" maxlength="4"') + '</div><div>' + field('s', 'رمزي (ls -l)', 'rwxr-xr-x') + '</div></div>' + chips('i', ['644', '755', '600', '700', '640', '750', '664', '400', '1777', '2775', '4755']) + field('x', 'عدّل بعبارات رمزية مثل chmod: u+x,go-w', '') + '<div id="o"></div>',
   body='<h2>أوضاع شائعة</h2><table><tr><th>644</th><td>rw-r--r--</td><td>ملفات عادية</td></tr><tr><th>755</th><td>rwxr-xr-x</td><td>سكربتات ومجلدات</td></tr><tr><th>600</th><td>rw-------</td><td>ملفات خاصة ومفاتيح SSH الخاصة (ssh يرفض مفتاحا يقرأه غير مالكه)</td></tr><tr><th>700</th><td>rwx------</td><td>مجلد ~/.ssh</td></tr><tr><th>1777</th><td>rwxrwxrwt</td><td>مجلد /tmp (بت sticky)</td></tr><tr><th>2775</th><td>rwxrwsr-x</td><td>مجلد مشروع مشترك (setgid يحافظ على المجموعة)</td></tr></table><h2>تجنب chmod -R 777</h2><p>يعطي الجميع صلاحية الكتابة ويجعل كل الملفات قابلة للتنفيذ. اضبط المجلدات والملفات كلا على حدة بأمر <code>find</code> كما في الأوامر أعلاه. للمجلدات المشتركة استخدم ملكية المجموعة مع setgid (2775).</p><h2>العبارات الرمزية</h2><p>اكتب عبارات مثل <code>u+x</code> أو <code>go-w</code> أو <code>a=rx</code> في الخانة الأخيرة لترى الوضع الناتج. تم اختبار النتيجة مقابل chmod الحقيقي. راجع أيضا <a href="/ar/umask/">حاسبة umask</a>.</p>'),
 'js': """var ids=['u','g','o'],a=$('i'),s=$('s'),x=$('x'),o=$('o');
function fromBoxes(){var d=[0,0,0],sp=0;ids.forEach(function(k,j){[4,2,1].forEach(function(b){if($(k+b).checked)d[j]+=b})});[4,2,1].forEach(function(b){if($('s'+b).checked)sp+=b});return (sp?String(sp):'')+d.join('')}
function toBoxes(oct){var p=oct.padStart(4,'0');ids.forEach(function(k,j){var v=+p[j+1];[4,2,1].forEach(function(b){$(k+b).checked=!!(v&b)})});[4,2,1].forEach(function(b){$('s'+b).checked=!!(+p[0]&b)})}
function show(oct){var r=DT.chmodFromOctal(oct);if(r.error)return err(o,r.error);a.value=oct;s.value=r.symbolic;toBoxes(oct);
var m=oct.replace(/^0+(?=\\d{3})/,'');
o.innerHTML=box('chmod',  'chmod '+m+' file','c1')+box(T('Recursive','تكراري'),'chmod -R '+m+' dir','c2')+box(T('Directories 755 and files 644 separately','المجلدات 755 والملفات 644 على حدة'),'find dir -type d -exec chmod 755 {} +\\nfind dir -type f -exec chmod 644 {} +','c3')+box('ls -l','-'+r.symbolic,'c4')}
a.oninput=function(){var v=a.value.trim();var r=DT.chmodFromOctal(v);if(r.error)return err(o,r.error);show(v)};
s.oninput=function(){var r=DT.chmodFromSymbolic(s.value.trim());if(r.error)return err(o,r.error);show(r.octal.replace(/^0(?=\\d{3})/,''))};
x.oninput=function(){if(!x.value.trim())return;var r=DT2.chmodApply(a.value.trim()||'644',x.value);if(r.error)return err(o,r.error);show(r.octal)};
document.querySelectorAll('.pm input').forEach(function(c){c.onchange=function(){show(fromBoxes())}});a.oninput();""",
}
TOOL['umask'] = {
 'en': dict(name='umask calculator', title='umask Calculator: default file and directory permissions', desc='Free Linux umask calculator. Enter a umask like 022 to see default permissions for new files (644) and directories (755), or find the umask for a mode.',
   form=field('i', 'umask (octal)', '022', extra='inputmode="numeric" maxlength="4"') + chips('i', ['022', '027', '077', '002', '007', '000']) + '<div id="o"></div>' + '<div class="card">' + field('d', 'Find the umask for a wanted directory mode', '750', extra='inputmode="numeric" maxlength="3"') + '<div id="o2"></div></div>',
   body='<h2>How umask works</h2><p>New files start from mode 666 and new directories from 777. The umask bits are then removed: <code>mode AND NOT umask</code>. It is a bitwise operation, not plain subtraction. For example umask 027 gives files 640 and directories 750.</p><h2>Typical choices</h2><table><tr><th>022</th><td>files 644, dirs 755</td><td>common default for users</td></tr><tr><th>027</th><td>files 640, dirs 750</td><td>no access for others</td></tr><tr><th>077</th><td>files 600, dirs 700</td><td>private to the owner</td></tr><tr><th>002</th><td>files 664, dirs 775</td><td>group-writable shared projects</td></tr></table><p>Files never get execute bits from umask, because the base is 666. Set it with <code>umask 027</code> in a shell or profile. Related: <a href="/chmod/">chmod calculator</a>.</p>'),
 'ar': dict(name='حاسبة umask', title='حاسبة umask: الصلاحيات الافتراضية للملفات والمجلدات', desc='حاسبة umask مجانية للينكس. أدخل umask مثل 022 لترى الصلاحيات الافتراضية للملفات الجديدة (644) والمجلدات (755)، أو اعرف umask المناسب لوضع معين.',
   form=field('i', 'umask (ثماني)', '022', extra='inputmode="numeric" maxlength="4"') + chips('i', ['022', '027', '077', '002', '007', '000']) + '<div id="o"></div>' + '<div class="card">' + field('d', 'اعرف umask لوضع مجلد مطلوب', '750', extra='inputmode="numeric" maxlength="3"') + '<div id="o2"></div></div>',
   body='<h2>كيف يعمل umask</h2><p>الملفات الجديدة تبدأ من الوضع 666 والمجلدات الجديدة من 777، ثم تُزال بتات umask: <code>الوضع AND NOT umask</code>. هذه عملية على البتات وليست طرحا عاديا. مثلا umask 027 يعطي الملفات 640 والمجلدات 750.</p><h2>اختيارات شائعة</h2><table><tr><th>022</th><td>ملفات 644، مجلدات 755</td><td>الافتراضي الشائع</td></tr><tr><th>027</th><td>ملفات 640، مجلدات 750</td><td>بدون وصول للآخرين</td></tr><tr><th>077</th><td>ملفات 600، مجلدات 700</td><td>خاص بالمالك</td></tr><tr><th>002</th><td>ملفات 664، مجلدات 775</td><td>مشاريع مشتركة للمجموعة</td></tr></table><p>الملفات لا تحصل على صلاحية التنفيذ من umask لأن الأساس 666. اضبطه بالأمر <code>umask 027</code> في الطرفية أو ملف profile. مرتبط: <a href="/ar/chmod/">حاسبة chmod</a>.</p>'),
 'js': """function go(){var r=DT2.umask($('i').value),o=$('o');if(r.error)return err(o,r.error);
o.innerHTML='<table><tr><th>'+T('New files','ملفات جديدة')+'</th><td>'+r.file+'</td><td>'+r.fileSym+'</td></tr><tr><th>'+T('New directories','مجلدات جديدة')+'</th><td>'+r.dir+'</td><td>'+r.dirSym+'</td></tr><tr><th>'+T('Symbolic form','الصيغة الرمزية')+'</th><td colspan="2">umask -S = '+r.symbolicUmask+'</td></tr></table>'+box('Shell','umask '+r.umask,'c1')}
function go2(){var r=DT2.umaskForDirMode($('d').value),o=$('o2');if(r.error)return err(o,r.error);o.innerHTML=box('umask','umask '+r.umask,'c2')}
$('i').oninput=go;$('d').oninput=go2;go();go2();""",
}
TOOL['cron'] = {
 'en': dict(name='Cron expression explainer', title='Cron Expression Explainer: next run times', desc='Check a cron expression and see the next 10 run times in UTC or any time zone. Supports lists, ranges, steps and month or day names. Free, in your browser.',
   form=field('i', 'Cron expression (minute hour day-of-month month day-of-week)', '*/15 9-17 * * 1-5') + chips('i', ['* * * * *', '*/5 * * * *', '0 * * * *', '0 2 * * *', '30 3 * * 0', '0 9 * * 1-5', '0 0 1 * *']) + field('z', 'Time zone (UTC or an IANA name like Europe/Berlin)', 'UTC', extra='list="zl" autocomplete="off"') + '<datalist id="zl"></datalist><button class="b" id="b" type="button">%s</button><div id="o"></div>',
   body='<h2>Fields</h2><table><tr><th>minute</th><td>0-59</td></tr><tr><th>hour</th><td>0-23</td></tr><tr><th>day of month</th><td>1-31</td></tr><tr><th>month</th><td>1-12 or JAN-DEC</td></tr><tr><th>day of week</th><td>0-7 (0 and 7 are Sunday) or SUN-SAT</td></tr></table><h2>Notes</h2><p>Supports <code>*</code>, lists (<code>1,15</code>), ranges (<code>9-17</code>) and steps (<code>*/10</code>).</p><h2>Supported syntax</h2><p>Standard 5-field Vixie/POSIX cron: <code>*</code>, lists, ranges, steps (<code>*/10</code>, <code>1-30/5</code>, <code>5/15</code> meaning 5 to the maximum), and JAN-DEC and SUN-SAT names. <strong>Not supported:</strong> a seconds field, <code>?</code>, <code>L</code>, <code>W</code>, <code>#</code> (Quartz and Spring extras), <code>@daily</code> style shortcuts, and names combined with steps in odd ways. Other cron implementations can differ on these.</p><h2>Time zones and DST</h2><p>Times are UTC unless you enter a time zone. With a zone, the fields are matched against the local wall clock of that zone. A time that does not exist (spring-forward gap) is shown as skipped, and a time that happens twice (fall-back) is listed once at its first occurrence. Real cron daemons handle these cases differently, so avoid scheduling jobs between 01:00 and 03:00 on DST change days. Impossible dates such as <code>0 0 30 2 *</code> never run. When both day-of-month and day-of-week are restricted (neither starts with <code>*</code>), standard cron runs when <em>either</em> matches. For systemd, use the <a href="/systemd/">systemd timer generator</a>.</p>'),
 'ar': dict(name='شرح تعبير cron', title='شرح تعبير cron: أوقات التشغيل القادمة', desc='افحص تعبير cron واعرف أوقات التشغيل العشرة القادمة بتوقيت UTC. يدعم القوائم والنطاقات والخطوات وأسماء الأشهر والأيام. مجاني ويعمل في متصفحك.',
   form=field('i', 'تعبير cron (دقيقة ساعة يوم-الشهر شهر يوم-الأسبوع)', '*/15 9-17 * * 1-5') + chips('i', ['* * * * *', '*/5 * * * *', '0 * * * *', '0 2 * * *', '30 3 * * 0', '0 9 * * 1-5', '0 0 1 * *']) + field('z', 'المنطقة الزمنية (UTC أو اسم IANA مثل Europe/Berlin)', 'UTC', extra='list="zl" autocomplete="off"') + '<datalist id="zl"></datalist><button class="b" id="b" type="button">%s</button><div id="o"></div>',
   body='<h2>الحقول</h2><table><tr><th>الدقيقة</th><td>0-59</td></tr><tr><th>الساعة</th><td>0-23</td></tr><tr><th>يوم الشهر</th><td>1-31</td></tr><tr><th>الشهر</th><td>1-12 أو JAN-DEC</td></tr><tr><th>يوم الأسبوع</th><td>0-7 (0 و7 الأحد) أو SUN-SAT</td></tr></table><h2>ملاحظات</h2><p>يدعم <code>*</code> والقوائم (<code>1,15</code>) والنطاقات (<code>9-17</code>) والخطوات (<code>*/10</code>).</p><h2>الصيغة المدعومة</h2><p>صيغة cron القياسية بخمسة حقول (Vixie/POSIX): <code>*</code> والقوائم والنطاقات والخطوات وأسماء الأشهر والأيام. <strong>غير مدعوم:</strong> حقل الثواني، و<code>?</code> و<code>L</code> و<code>W</code> و<code>#</code> (إضافات Quartz وSpring) واختصارات مثل <code>@daily</code>. تختلف تطبيقات cron في هذه النقاط.</p><h2>المناطق الزمنية والتوقيت الصيفي</h2><p>الأوقات بتوقيت UTC ما لم تدخل منطقة زمنية. مع المنطقة تُطابق الحقول ساعة الجدار المحلية. الوقت غير الموجود (قفزة الربيع) يظهر كـ skipped، والوقت المتكرر (رجوع الخريف) يُعرض مرة واحدة. تتعامل خدمات cron الفعلية مع هذه الحالات بشكل مختلف. التواريخ المستحيلة مثل <code>0 0 30 2 *</code> لا تعمل أبدا. عند تقييد يوم الشهر ويوم الأسبوع معا (ولا يبدأ أي منهما بـ <code>*</code>) ينفذ cron القياسي عند تطابق أي منهما. لـ systemd استخدم <a href="/ar/systemd/">مولد مؤقتات systemd</a>.</p>'),
 'js': """function go(){var o=$('o'),r=DT.nextRuns($('i').value,Date.now(),10,$('z').value.trim()||'UTC');if(r.error)return err(o,r.error);
o.innerHTML=r.runs.length?'<table>'+r.runs.map(function(x,i){return '<tr><th>'+(i+1)+'</th><td>'+x+'</td></tr>'}).join('')+'</table>':'<p>'+T('No run in the next 30 years (impossible date?).','لا تشغيل خلال 30 سنة (تاريخ مستحيل؟).')+'</p>'}
try{var zl=$('zl');(Intl.supportedValuesOf('timeZone')||[]).forEach(function(z){var op=document.createElement('option');op.value=z;zl.appendChild(op)})}catch(e){}
$('b').onclick=go;$('i').oninput=go;$('z').oninput=go;go();""",
}
TOOL['systemd'] = {
 'en': dict(name='systemd timer generator', title='systemd Timer Generator: OnCalendar, .timer and .service files', desc='Generate a systemd timer and service unit with the right OnCalendar value. Every N minutes, hourly, daily, weekly or monthly. Free, in your browser.',
   form='<div class="row"><div><label for="k">Schedule</label><select id="k"><option value="everyMinutes">Every N minutes</option><option value="hourly">Hourly</option><option value="daily" selected>Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></div><div>' + field('t', 'Time (HH:MM)', '02:30') + '</div><div>' + field('n', 'Minutes (every N)', '15', extra='inputmode="numeric"') + '</div><div>' + field('m', 'Day of month', '1', extra='inputmode="numeric"') + '</div></div><label>Days (weekly)</label><div class="chips" id="days"></div>' + field('nm', 'Unit name', 'backup') + field('c', 'Command (full path)', '/usr/local/bin/backup.sh') + '<label><input type="checkbox" id="pe" checked> Persistent (run missed jobs after downtime)</label><div id="o"></div>',
   body='<h2>cron vs systemd timers</h2><p>Timers run a <code>.service</code> unit on a schedule. They log to the journal (<code>journalctl -u name.service</code>) and <code>Persistent=true</code> runs a missed job after the machine was off. Save both files in <code>/etc/systemd/system/</code>, then run the enable command shown.</p><h2>Check the schedule</h2><p>Verify any OnCalendar value with <code>systemd-analyze calendar "Mon,Fri *-*-* 09:00:00"</code>. Our generated values are tested against this command. Times use the system time zone unless you add one to the expression.</p>'),
 'ar': dict(name='مولد مؤقتات systemd', title='مولد مؤقتات systemd: OnCalendar وملفات timer وservice', desc='ولّد ملفي timer وservice لـ systemd مع قيمة OnCalendar الصحيحة: كل N دقيقة أو كل ساعة أو يوميا أو أسبوعيا أو شهريا. مجاني ويعمل في متصفحك.',
   form='<div class="row"><div><label for="k">الجدولة</label><select id="k"><option value="everyMinutes">كل N دقيقة</option><option value="hourly">كل ساعة</option><option value="daily" selected>يوميا</option><option value="weekly">أسبوعيا</option><option value="monthly">شهريا</option></select></div><div>' + field('t', 'الوقت (HH:MM)', '02:30') + '</div><div>' + field('n', 'الدقائق (كل N)', '15', extra='inputmode="numeric"') + '</div><div>' + field('m', 'يوم الشهر', '1', extra='inputmode="numeric"') + '</div></div><label>الأيام (أسبوعيا)</label><div class="chips" id="days"></div>' + field('nm', 'اسم الوحدة', 'backup') + field('c', 'الأمر (بالمسار الكامل)', '/usr/local/bin/backup.sh') + '<label><input type="checkbox" id="pe" checked> Persistent (تشغيل المهام الفائتة بعد توقف الجهاز)</label><div id="o"></div>',
   body='<h2>cron مقابل مؤقتات systemd</h2><p>المؤقت يشغل وحدة <code>.service</code> حسب جدول. يسجل في journal (<code>journalctl -u name.service</code>) والخيار <code>Persistent=true</code> يشغل المهمة الفائتة إذا كان الجهاز مطفأ. احفظ الملفين في <code>/etc/systemd/system/</code> ثم نفذ أمر التفعيل الظاهر.</p><h2>تحقق من الجدول</h2><p>تحقق من أي قيمة OnCalendar بالأمر <code>systemd-analyze calendar "Mon,Fri *-*-* 09:00:00"</code>. القيم التي نولدها مختبرة بهذا الأمر. الأوقات بتوقيت النظام ما لم تضف منطقة زمنية في التعبير.</p>'),
 'js': """var D=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],sel={Mon:1};
$('days').innerHTML=D.map(function(d){return '<button type="button" data-d="'+d+'">'+d+'</button>'}).join('');
function paint(){$('days').querySelectorAll('button').forEach(function(b){b.style.borderColor=sel[b.dataset.d]?'var(--ac)':'';b.style.fontWeight=sel[b.dataset.d]?'700':''})}
$('days').onclick=function(e){var b=e.target.closest('button');if(!b)return;sel[b.dataset.d]=!sel[b.dataset.d];paint();go()};
function tw(w){if(document.documentElement.lang!=='ar')return w;var m=/^Every (\d+) minutes/.exec(w);if(m)return 'كل '+m[1]+' دقيقة لا تقسم الساعة بالتساوي. يعيد systemd العد عند كل ساعة كاملة، فتكون الفترة قبل :00 أقصر. للحصول على فاصل دقيق استخدم OnUnitActiveSec='+m[1]+'min في ملف المؤقت بدلا من ذلك.';m=/^Day (\d+) does/.exec(w);if(m)return 'اليوم '+m[1]+' غير موجود في كل الأشهر (فبراير، وبعض الأشهر لليوم 31). يتخطى systemd تلك الأشهر.';return w}
function go(){var o=$('o'),r=DT2.timerSpec({kind:$('k').value,n:$('n').value,time:$('t').value,day:$('m').value,days:D.filter(function(d){return sel[d]}),name:$('nm').value,command:$('c').value,persistent:$('pe').checked});
if(r.error)return err(o,r.error);o.innerHTML=r.warnings.map(function(w){return '<p class="warn">'+esc(tw(w))+'</p>'}).join('')+box('OnCalendar',r.onCalendar,'c1')+box(r.name+'.service',r.service,'c2')+box(r.name+'.timer',r.timer,'c3')+box(T('Enable','التفعيل'),'sudo cp '+r.name+'.service '+r.name+'.timer /etc/systemd/system/\\n'+r.enable,'c4')}
['k','t','n','m','nm','c','pe'].forEach(function(i){$(i).oninput=go;$(i).onchange=go});paint();go();""",
}
TOOL['k8s'] = {
 'en': dict(name='Kubernetes resource calculator', title='Kubernetes Resource Calculator: CPU and memory requests, limits, node fit', desc='Convert Kubernetes CPU and memory units, total requests and limits for N replicas, and see how many pods fit on a node. Generates the resources YAML. Free.',
   form='<div class="row"><div>' + field('cr', 'CPU request', '250m') + '</div><div>' + field('mr', 'Memory request', '256Mi') + '</div><div>' + field('cl', 'CPU limit (optional)', '500m') + '</div><div>' + field('ml', 'Memory limit (optional)', '512Mi') + '</div></div>' + field('rp', 'Replicas', '6', extra='inputmode="numeric"') + '<div class="row"><div>' + field('nc', 'Node CPU (optional)', '4') + '</div><div>' + field('nm', 'Node memory', '16Gi') + '</div><div>' + field('rc', 'Reserved CPU (system, kubelet)', '200m') + '</div><div>' + field('rm', 'Reserved memory', '1Gi') + '</div></div><div id="o"></div>',
   body='<h2>Units</h2><table><tr><th>500m</th><td>0.5 CPU core (m = milli)</td></tr><tr><th>256Mi</th><td>256 x 1024 x 1024 bytes (binary)</td></tr><tr><th>256M</th><td>256,000,000 bytes (decimal)</td></tr><tr><th>128974848, 129e6</th><td>plain bytes, exponent form</td></tr></table><p>Mi and M are not the same. A common mistake is writing memory as <code>400m</code>, which means 0.4 bytes. The tool warns about it.</p><h2>Requests and limits</h2><p>The scheduler places pods using <strong>requests</strong>. <strong>Limits</strong> cap usage: CPU is throttled, memory over the limit gets the container OOM-killed. A limit lower than the request is rejected. Node fit here is a planning estimate by requests only. It does not model DaemonSets, pod count limits or eviction thresholds, so check <code>kubectl describe node</code> for real allocatable values. Units follow the <a href="https://kubernetes.io/docs/reference/kubernetes-api/common-definitions/quantity/" rel="noopener">Kubernetes quantity</a> documentation.</p>'),
 'ar': dict(name='حاسبة موارد Kubernetes', title='حاسبة موارد Kubernetes: طلبات وحدود CPU والذاكرة وتوزيعها على العقد', desc='حوّل وحدات CPU والذاكرة في Kubernetes، واحسب مجموع الطلبات والحدود لعدد من النسخ، واعرف كم Pod تتسع في العقدة. تولد YAML الموارد. مجانية.',
   form='<div class="row"><div>' + field('cr', 'طلب CPU', '250m') + '</div><div>' + field('mr', 'طلب الذاكرة', '256Mi') + '</div><div>' + field('cl', 'حد CPU (اختياري)', '500m') + '</div><div>' + field('ml', 'حد الذاكرة (اختياري)', '512Mi') + '</div></div>' + field('rp', 'عدد النسخ', '6', extra='inputmode="numeric"') + '<div class="row"><div>' + field('nc', 'CPU العقدة (اختياري)', '4') + '</div><div>' + field('nm', 'ذاكرة العقدة', '16Gi') + '</div><div>' + field('rc', 'CPU محجوز (النظام وkubelet)', '200m') + '</div><div>' + field('rm', 'ذاكرة محجوزة', '1Gi') + '</div></div><div id="o"></div>',
   body='<h2>الوحدات</h2><table><tr><th>500m</th><td>نصف نواة CPU (m = ملّي)</td></tr><tr><th>256Mi</th><td>256 × 1024 × 1024 بايت (ثنائي)</td></tr><tr><th>256M</th><td>256,000,000 بايت (عشري)</td></tr><tr><th>128974848, 129e6</th><td>بايتات خام وصيغة الأس</td></tr></table><p>Mi وM ليسا نفس الشيء. خطأ شائع كتابة الذاكرة <code>400m</code> وهو يعني 0.4 بايت. الأداة تحذر منه.</p><h2>الطلبات والحدود</h2><p>المجدول يضع الـ Pods حسب <strong>الطلبات</strong>. أما <strong>الحدود</strong> فتحدد الاستهلاك: يتم خنق CPU، والحاوية التي تتجاوز حد الذاكرة تُقتل بـ OOM. الحد الأقل من الطلب مرفوض. توزيع العقد هنا تقدير للتخطيط حسب الطلبات فقط، ولا يشمل DaemonSets أو حد عدد الـ Pods أو عتبات الإخلاء، فراجع <code>kubectl describe node</code> للقيم الحقيقية. الوحدات حسب توثيق <a href="https://kubernetes.io/docs/reference/kubernetes-api/common-definitions/quantity/" rel="noopener">Kubernetes quantity</a>.</p>'),
 'js': """function go(){var o=$('o'),r=DT2.k8sResources({cpuReq:$('cr').value,memReq:$('mr').value,cpuLim:$('cl').value,memLim:$('ml').value,replicas:$('rp').value,nodeCpu:$('nc').value,nodeMem:$('nm').value,reservedCpu:$('rc').value,reservedMem:$('rm').value});
if(r.error)return err(o,r.error);var t=r.total,h='';r.warnings.forEach(function(w){h+='<p class="warn">'+esc(w)+'</p>'});
h+='<table><tr><th></th><th>CPU</th><th>Memory</th></tr><tr><th>'+T('Requests x ','الطلبات × ')+esc($('rp').value)+'</th><td>'+t.cpuReq+'</td><td>'+t.memReq+'</td></tr>'+(t.cpuLim||t.memLim?'<tr><th>'+T('Limits x ','الحدود × ')+esc($('rp').value)+'</th><td>'+(t.cpuLim||'-')+'</td><td>'+(t.memLim||'-')+'</td></tr>':'')+'</table>';
if(r.node)h+=r.node.fits?'<p class="ok">'+T(r.node.perNode+' pods fit per node (limited by '+r.node.limitedBy+'). Nodes needed for '+esc($('rp').value)+' replicas: '+r.node.nodesNeeded+'.',r.node.perNode+' Pod في العقدة الواحدة (المحدّد: '+r.node.limitedBy+'). العقد المطلوبة لـ '+esc($('rp').value)+' نسخة: '+r.node.nodesNeeded+'.')+'</p>':'<p class="err">'+T('One pod does not fit on this node.','لا يتسع Pod واحد في هذه العقدة.')+'</p>';
o.innerHTML=h+box('YAML',r.yaml,'c1')}
['cr','mr','cl','ml','rp','nc','nm','rc','rm'].forEach(function(i){$(i).oninput=go});go();""",
}
TOOL['yaml'] = {
 'en': dict(name='YAML validator', title='YAML Validator and Repair: syntax check, JSON converter, safe fixes', desc='Check YAML syntax with exact line and column errors, convert YAML to JSON, and preview safe repairs as a diff before applying. Warns about YAML 1.1 traps. Free, in your browser.',
   form='<label for="m">Check against</label><select id="m"><option value="">Syntax only</option><option value="github-actions">GitHub Actions workflow (JSON Schema)</option><option value="compose">Docker Compose (JSON Schema)</option><option value="kubernetes">Kubernetes 1.34: Pod, Deployment, Service, ConfigMap, Ingress (JSON Schema)</option></select>' + field('i', 'YAML', 'name: demo\nenabled: yes\nports:\n  - 80\n  - 443\n', 'textarea', extra='rows="12"') + '<button class="b" id="j" type="button">Convert to JSON</button><button class="b" id="r" type="button">Propose repair</button><div id="o"></div><div id="o2"></div>',
   body='<h2>What it checks</h2><p>This tool checks YAML <strong>syntax</strong> using the YAML 1.2 core rules. It reports the line and column of each error, finds duplicate keys and undefined aliases, and converts the result to JSON. Syntax checking is the default. Optional schema modes (GitHub Actions workflow, Docker Compose, Kubernetes 1.34 Pod, Deployment, Service, ConfigMap and Ingress) check structure and types against the published JSON Schema and are labelled separately, with the schema source shown. A schema match does <strong>not</strong> prove that a tool accepts the file at runtime, and Ansible and GitLab CI schemas are not included yet. The Kubernetes mode checks only those five kinds, from the schemas of one Kubernetes version (1.34); other kinds are listed as not checked, and custom resources are not covered.</p><h2>YAML 1.1 warnings</h2><p>Some tools (PyYAML, Ansible, older parsers) still follow YAML 1.1. For them <code>yes</code>, <code>no</code>, <code>on</code>, <code>off</code> are booleans, <code>0755</code> is octal and <code>22:22</code> is a base-60 number. This page warns about such unquoted values and leaves them unchanged. Merge keys (<code>&lt;&lt;: *anchor</code>) are applied, as Docker Compose and GitLab CI expect.</p><h2>Repair</h2><p>Repair only proposes changes and shows a diff. Nothing changes until you press Apply. It removes a byte order mark, converts CRLF to LF, replaces tabs in indentation, strips trailing spaces and adds a final newline. For a valid file each step is kept only if the parsed data stays identical, so spaces inside block scalars are never touched. For an invalid file only the syntax steps are offered and the result is marked for review, because the original meaning cannot be proven.</p><h2>Safety limits</h2><p>Input is limited to 1 MiB, 100 documents, 100 alias references and 200 levels of brackets. This stops alias expansion bombs and deeply nested input from freezing your browser. Custom tags such as <code>!!set</code> and <code>!!binary</code> are not converted. Your text never leaves your device. The parser is the open source <a href="https://github.com/eemeli/yaml" rel="noopener">yaml</a> package (ISC license), bundled with the site.'),
 'ar': dict(name='فاحص YAML', title='فاحص YAML وإصلاحه: فحص الصياغة والتحويل إلى JSON وإصلاحات آمنة', desc='افحص صياغة YAML مع سطر وعمود كل خطأ، وحوّله إلى JSON، وشاهد الإصلاحات الآمنة كفروقات قبل تطبيقها. يحذر من مطبات YAML 1.1. مجاني ويعمل في متصفحك.',
   form='<label for="m">افحص مقابل</label><select id="m"><option value="">الصياغة فقط</option><option value="github-actions">سير عمل GitHub Actions (JSON Schema)</option><option value="compose">Docker Compose (JSON Schema)</option><option value="kubernetes">Kubernetes 1.34: Pod, Deployment, Service, ConfigMap, Ingress (JSON Schema)</option></select>' + field('i', 'YAML', 'name: demo\nenabled: yes\nports:\n  - 80\n  - 443\n', 'textarea', extra='rows="12"') + '<button class="b" id="j" type="button">حوّل إلى JSON</button><button class="b" id="r" type="button">اقترح إصلاحا</button><div id="o"></div><div id="o2"></div>',
   body='<h2>ماذا تفحص الأداة</h2><p>تفحص الأداة <strong>صياغة</strong> YAML وفق قواعد YAML 1.2. تعرض سطر وعمود كل خطأ، وتكشف المفاتيح المكررة والإشارات (alias) غير المعرّفة، وتحول النتيجة إلى JSON. فحص الصياغة هو الافتراضي. أوضاع المخططات الاختيارية (سير عمل GitHub Actions وDocker Compose وKubernetes 1.34 لأنواع Pod وDeployment وService وConfigMap وIngress) تفحص البنية والأنواع مقابل JSON Schema المنشور وتُعرض منفصلة مع ذكر مصدر المخطط. مطابقة المخطط <strong>لا</strong> تثبت أن أداة ما ستقبل الملف وقت التشغيل، ومخططات Ansible وGitLab CI غير مضمنة بعد. وضع Kubernetes يفحص هذه الأنواع الخمسة فقط، بمخططات إصدار واحد (1.34)؛ الأنواع الأخرى تُذكر على أنها لم تُفحص، والموارد المخصصة غير مشمولة.</p><h2>تحذيرات YAML 1.1</h2><p>بعض الأدوات (PyYAML وAnsible ومحللات قديمة) ما زالت تتبع YAML 1.1. عندها <code>yes</code> و<code>no</code> و<code>on</code> و<code>off</code> قيم منطقية، و<code>0755</code> ثماني، و<code>22:22</code> رقم بالأساس 60. تحذرك الصفحة من هذه القيم غير المقتبسة وتتركها كما هي. مفاتيح الدمج (<code>&lt;&lt;: *anchor</code>) تُطبَّق كما يتوقع Docker Compose وGitLab CI.</p><h2>الإصلاح</h2><p>الإصلاح يقترح فقط ويعرض الفروق (diff). لا يتغير شيء حتى تضغط تطبيق. يزيل علامة BOM ويحول CRLF إلى LF ويستبدل التابات في الإزاحة ويحذف المسافات في آخر الأسطر ويضيف سطرا أخيرا. في الملف الصالح تبقى كل خطوة فقط إذا بقيت البيانات المقروءة مطابقة تماما، فلا تُمس المسافات داخل كتل النص. في الملف غير الصالح تُعرض خطوات الصياغة فقط وتُعلَّم النتيجة للمراجعة لأن المعنى الأصلي لا يمكن إثباته.</p><h2>حدود الأمان</h2><p>حجم المدخل حتى 1 ميبيبايت و100 مستند و100 إشارة alias و200 مستوى من الأقواس. هذا يمنع هجمات تضخيم الـ alias والتداخل العميق من تجميد المتصفح. الوسوم المخصصة مثل <code>!!set</code> و<code>!!binary</code> لا تُحوَّل. نصك لا يغادر جهازك. المحلل هو حزمة <a href="https://github.com/eemeli/yaml" rel="noopener">yaml</a> مفتوحة المصدر (رخصة ISC) مضمنة مع الموقع.'),
 'js': open('yaml-page.js').read(),
}
TOOL['regex'] = {
 'en': dict(name='Regex tester', title='Regex Tester: test JavaScript regular expressions with groups', desc='Test JavaScript regular expressions live. See matches, indexes, capture groups and named groups. Runs locally in your browser, your text is never sent anywhere.',
   form='<div class="row"><div class="f3">' + field('p', 'Pattern (without slashes)', '(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})') + '</div><div>' + field('f', 'Flags', 'g') + '</div></div><div class="chips"><button type="button" id="p1">IPv4</button><button type="button" id="p2">Date YYYY-MM-DD</button><button type="button" id="p3">Named groups</button></div>' + field('t', 'Text', '10.0.0.1 and 192.168.1.254 are private addresses.', 'textarea') + '<div id="o"></div>',
   body='<h2>Notes</h2><p>This uses your browser\'s JavaScript regular expression engine, so syntax follows JavaScript (ECMAScript), not PCRE or Python. Lookbehind and named groups <code>(?&lt;name&gt;...)</code> work in current browsers. Flags: <code>g</code> all matches, <code>i</code> ignore case, <code>m</code> multiline, <code>s</code> dot matches newline, <code>u</code> unicode, <code>y</code> sticky, <code>d</code> indices.</p><h2>Performance</h2><p>Patterns with nested repeats such as <code>(a+)+$</code> can take exponential time on some input. If a page seems stuck, simplify the pattern. Up to 200 matches are shown.</p><p>Your pattern and text never leave your device.</p>'),
 'ar': dict(name='اختبار Regex', title='اختبار Regex: جرّب التعبيرات النمطية JavaScript مع المجموعات', desc='اختبر التعبيرات النمطية في JavaScript مباشرة. شاهد التطابقات والمواضع والمجموعات المسماة. تعمل محليا في متصفحك ولا يُرسل نصك لأي مكان.',
   form='<div class="row"><div class="f3">' + field('p', 'النمط (بدون شرطات مائلة)', '(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})') + '</div><div>' + field('f', 'الأعلام', 'g') + '</div></div><div class="chips"><button type="button" id="p1">IPv4</button><button type="button" id="p2">تاريخ YYYY-MM-DD</button><button type="button" id="p3">مجموعات مسماة</button></div>' + field('t', 'النص', '10.0.0.1 and 192.168.1.254 are private addresses.', 'textarea') + '<div id="o"></div>',
   body='<h2>ملاحظات</h2><p>تستخدم الأداة محرك التعبيرات النمطية في متصفحك، فالصيغة هي JavaScript (ECMAScript) وليست PCRE أو Python. المجموعات المسماة <code>(?&lt;name&gt;...)</code> والنظر للخلف تعمل في المتصفحات الحديثة. الأعلام: <code>g</code> كل التطابقات، <code>i</code> تجاهل الحالة، <code>m</code> متعدد الأسطر، <code>s</code> النقطة تطابق السطر الجديد، <code>u</code> يونيكود، <code>y</code> لاصق، <code>d</code> المواضع.</p><h2>الأداء</h2><p>الأنماط ذات التكرار المتداخل مثل <code>(a+)+$</code> قد تستغرق وقتا أسيا على بعض المدخلات. إذا بدت الصفحة عالقة بسّط النمط. تُعرض حتى 200 مطابقة.</p><p>النمط والنص لا يغادران جهازك.</p>'),
 'js': """var W=null,tm=null,seq=0;function go(){var o=$('o'),id=++seq;if(W)W.terminate();clearTimeout(tm);W=new Worker('/regex-worker.js');tm=setTimeout(function(){if(id!==seq)return;W.terminate();W=null;err(o,T('Stopped: the pattern took longer than 1 second (possible catastrophic backtracking).','تم الإيقاف: استغرق النمط أكثر من ثانية (احتمال تراجع كارثي).'))},1000);W.onmessage=function(e){if(id!==seq)return;clearTimeout(tm);render(e.data)};W.postMessage([$('p').value,$('f').value,$('t').value,200]);function render(r){if(r.error)return err(o,r.error);
var h='<p><b>'+r.count+'</b> '+T('match'+(r.count===1?'':'es'),'تطابق')+(r.truncated?T(' (first 200)',' (أول 200)'):'')+'</p>';
if(r.count)h+='<table><tr><th>#</th><th>'+T('Index','الموضع')+'</th><th>'+T('Match','التطابق')+'</th><th>'+T('Groups','المجموعات')+'</th></tr>'+r.matches.map(function(m,i){var g=m.groups.map(function(x,j){return (j+1)+': '+esc(x===undefined?'undefined':x)}).join('<br>');if(m.named)g+=(g?'<br>':'')+esc(JSON.stringify(m.named));return '<tr><td>'+(i+1)+'</td><td>'+m.index+'</td><td><code>'+esc(m.match)+'</code></td><td>'+g+'</td></tr>'}).join('')+'</table>';o.innerHTML=h}}
['p','f','t'].forEach(function(i){$(i).oninput=go});
$('p1').onclick=function(){$('p').value='\\\\b(?:\\\\d{1,3}\\\\.){3}\\\\d{1,3}\\\\b';go()};$('p2').onclick=function(){$('p').value='(\\\\d{4})-(\\\\d{2})-(\\\\d{2})';$('t').value='Released 2026-12-07, fixed 2027-01-15.';go()};
$('p3').onclick=function(){$('p').value='(?<key>\\\\w+)=(?<val>[^&]+)';$('t').value='a=1&b=two&c=3';go()};go();""",
}
TOOL['base64'] = {
 'en': dict(name='Base64 and URL encoder/decoder', title='Base64 and URL Encode/Decode Online', desc='Encode and decode Base64 and URL-encoded text in your browser. UTF-8 safe, works with Arabic and emoji. Nothing is uploaded.',
   form=field('i', 'Text', 'hello world', 'textarea') + '<div><button class="b" id="e64" type="button">Base64 encode</button><button class="b" id="d64" type="button">Base64 decode</button><button class="b" id="eu" type="button">URL encode</button><button class="b" id="du" type="button">URL decode</button></div><div id="o"></div>',
   body='<h2>Notes</h2><p>Text is handled as UTF-8, so Arabic and emoji round-trip. Base64 is an encoding, not encryption: anyone can decode it. Never treat a Base64 string as protected.</p><p>Kubernetes Secrets store values as Base64, which is why you often need to decode them. Related: <a href="/jwt/">JWT decoder</a>.</p>'),
 'ar': dict(name='ترميز Base64 وURL', title='ترميز وفك Base64 وURL أونلاين', desc='رمّز وفك نصوص Base64 وURL داخل متصفحك. تدعم UTF-8 فتعمل مع العربية والإيموجي. لا يتم رفع أي شيء.',
   form=field('i', 'النص', 'hello world', 'textarea') + '<div><button class="b" id="e64" type="button">ترميز Base64</button><button class="b" id="d64" type="button">فك Base64</button><button class="b" id="eu" type="button">ترميز URL</button><button class="b" id="du" type="button">فك URL</button></div><div id="o"></div>',
   body='<h2>ملاحظات</h2><p>يُعامل النص بترميز UTF-8 فيعمل مع العربية والإيموجي. Base64 ترميز وليس تشفيرا: يستطيع أي شخص فكه. لا تعتبر نص Base64 محميا.</p><p>أسرار Kubernetes تُخزن بصيغة Base64 ولهذا تحتاج غالبا لفكها. مرتبط: <a href="/ar/jwt/">فك JWT</a>.</p>'),
 'js': """var i=$('i'),o=$('o');function show(t,e){if(e)return err(o,e);o.innerHTML=box(T('Result','النتيجة'),t,'c1')}
$('e64').onclick=function(){show(DT.b64encode(i.value))};$('d64').onclick=function(){var r=DT.b64decode(i.value);show(r.text,r.error)};
$('eu').onclick=function(){show(DT.urlEncode(i.value))};$('du').onclick=function(){var r=DT.urlDecode(i.value);show(r.text,r.error)};""",
}
TOOL['jwt'] = {
 'en': dict(name='JWT decoder', title='JWT Decoder: read header, payload and expiry locally', desc='Decode a JSON Web Token in your browser: header, payload and exp/iat/nbf times. The token is never sent anywhere. Does not verify the signature.',
   form=field('i', 'JWT', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c', 'textarea') + '<button class="b" id="b" type="button">%s</button><div id="o"></div>',
   body='<h2>Notes</h2><p>This only decodes. It does <strong>not verify the signature</strong>, so never trust a token because it decodes. Decoding happens in your browser; the token is not sent, stored or logged by this site. Still, avoid pasting live production tokens into any tool you do not control.</p>'),
 'ar': dict(name='فك JWT', title='فك JWT: اقرأ الهيدر والحمولة والانتهاء محليا', desc='فك رمز JSON Web Token داخل متصفحك: الهيدر والحمولة وأوقات exp وiat وnbf. لا يُرسل الرمز لأي مكان. لا يتحقق من التوقيع.',
   form=field('i', 'JWT', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c', 'textarea') + '<button class="b" id="b" type="button">%s</button><div id="o"></div>',
   body='<h2>ملاحظات</h2><p>الأداة تفك الترميز فقط و<strong>لا تتحقق من التوقيع</strong>، فلا تثق في رمز لمجرد أنه يُفك. الفك يتم في متصفحك والموقع لا يرسل الرمز ولا يخزنه ولا يسجله. ومع ذلك تجنب لصق رموز إنتاج حية في أي أداة لا تتحكم بها.</p>'),
 'js': """function go(){var o=$('o'),r=DT.jwtDecode($('i').value);if(r.error)return err(o,r.error);
var tm=Object.keys(r.times).map(function(k){return k+': '+r.times[k]}).join('\\n')||'none';
o.innerHTML=box('Header',JSON.stringify(r.header,null,2),'c1')+box('Payload',JSON.stringify(r.payload,null,2),'c2')+box(T('Times (UTC)','الأوقات (UTC)'),tm,'c3')}
$('b').onclick=go;$('i').oninput=go;go();""",
}

PAGES = {
 'privacy': {'en': ('Privacy policy', 'Privacy policy for QuickDevTools: what data the tools process and what the host logs.',
   '<p>The tools on this site run in your browser. What you type into a tool (IP addresses, tokens, text, patterns) stays on your device. This site does not send it to a server, store it, or log it.</p><h2>What we store</h2><p>One preference in your browser local storage: the light or dark theme. For offline use, a service worker keeps copies of the pages and scripts in your browser cache storage. It never stores what you type into a tool. No cookies are set by this site. You can clear both in the site settings of your browser.</p><h2>Hosting</h2><p>The site is static files served by Cloudflare Pages. Like any web host, Cloudflare may process standard request data such as IP address and user agent to deliver and protect the site, under its own <a href="https://www.cloudflare.com/privacypolicy/" rel="noopener">privacy policy</a>. We do not receive that data.</p><h2>Analytics and ads</h2><p>There are no advertising or tracking scripts today. If privacy-friendly analytics or ads are added later, this page will be updated first and will say what is collected.</p><h2>Contact</h2><p>See the <a href="/contact/">contact page</a>.</p>'),
   'ar': ('سياسة الخصوصية', 'سياسة الخصوصية لموقع QuickDevTools: ما تعالجه الأدوات وما تسجله الاستضافة.',
   '<p>أدوات هذا الموقع تعمل داخل متصفحك. ما تكتبه في أي أداة (عناوين IP أو رموز أو نصوص أو أنماط) يبقى على جهازك. الموقع لا يرسله إلى خادم ولا يخزنه ولا يسجله.</p><h2>ما نخزنه</h2><p>تفضيل واحد في التخزين المحلي للمتصفح: السمة الفاتحة أو الداكنة. وللعمل دون اتصال يحتفظ عامل خدمة (service worker) بنسخ من صفحات الموقع وملفاته في تخزين الذاكرة المؤقتة للمتصفح، ولا يخزن أبدا ما تكتبه في أي أداة. لا يضع الموقع أي كوكيز. يمكنك مسح الاثنين من إعدادات الموقع في متصفحك.</p><h2>الاستضافة</h2><p>الموقع ملفات ثابتة تقدمها Cloudflare Pages. وكأي استضافة قد تعالج Cloudflare بيانات الطلب القياسية مثل عنوان IP ونوع المتصفح لتقديم الموقع وحمايته وفق <a href="https://www.cloudflare.com/privacypolicy/" rel="noopener">سياسة خصوصيتها</a>. نحن لا نستلم هذه البيانات.</p><h2>التحليلات والإعلانات</h2><p>لا توجد سكربتات إعلانات أو تتبع حاليا. إذا أضيفت لاحقا تحليلات تحترم الخصوصية أو إعلانات فستُحدّث هذه الصفحة أولا وتوضح ما يُجمع.</p><h2>التواصل</h2><p>راجع <a href="/ar/contact/">صفحة التواصل</a>.</p>')},
 'about': {'en': ('About QuickDevTools', 'About QuickDevTools: free browser-based tools for Linux, networking, Kubernetes and DevOps.',
   '<p>QuickDevTools is a small set of free tools for people who work with Linux, networks, Kubernetes and cloud infrastructure. Each tool runs in your browser, needs no sign-up, and has an English and an Arabic page.</p><h2>How we build</h2><ul><li>Calculations are plain code covered by automated tests. Where a real tool exists (chmod, umask, systemd-analyze), results are checked against it.</li><li>Each page explains the idea with examples and states its limits.</li><li>Your input is never sent anywhere.</li></ul><p>Found a wrong result or want a tool? See <a href="/contact/">contact</a>.</p>'),
   'ar': ('عن QuickDevTools', 'عن QuickDevTools: أدوات مجانية داخل المتصفح للينكس والشبكات وKubernetes وDevOps.',
   '<p>QuickDevTools مجموعة أدوات مجانية لمن يعمل مع لينكس والشبكات وKubernetes والبنية السحابية. كل أداة تعمل داخل المتصفح بدون تسجيل ولها صفحة بالعربية وأخرى بالإنجليزية.</p><h2>كيف نبني</h2><ul><li>الحسابات كود بسيط تغطيه اختبارات آلية. وحيث توجد أداة حقيقية (chmod وumask وsystemd-analyze) تتم مقارنة النتائج بها.</li><li>كل صفحة تشرح الفكرة بأمثلة وتذكر حدودها.</li><li>مدخلاتك لا تُرسل لأي مكان.</li></ul><p>وجدت نتيجة خاطئة أو تريد أداة؟ راجع <a href="/ar/contact/">التواصل</a>.</p>')},
 'contact': {'en': ('Contact', 'Contact QuickDevTools: report a wrong result or request a tool.',
   '<p>To report a bug, a wrong result, or to request a tool, open an issue on <a href="%s/issues" rel="noopener">GitHub</a>. Please do not post secrets, tokens or private hostnames in public issues.</p>' % REPO),
   'ar': ('تواصل', 'تواصل مع QuickDevTools: أبلغ عن نتيجة خاطئة أو اطلب أداة.',
   '<p>للإبلاغ عن خطأ أو نتيجة خاطئة أو لطلب أداة افتح بلاغا (issue) على <a href="%s/issues" rel="noopener">GitHub</a>. من فضلك لا تنشر أسرارا أو رموزا أو أسماء مضيفين خاصة في البلاغات العامة.</p>' % REPO)},
}

def path(slug, lang):
    return ('/' if lang == 'en' else '/ar/') + (slug + '/' if slug else '')

def header(lang, slug):
    l = L[lang]; other = 'ar' if lang == 'en' else 'en'
    nav = ''.join('<a href="%s"%s>%s</a>' % (path(t, lang), ' aria-current="page"' if t == slug else '', TOOL[t][lang]['name']) for t in TOOLS)
    return ('<header><div class="w top"><a class="logo" href="%s">Quick<b>DevTools</b></a><nav aria-label="%s">%s</nav><div class="ctl"><button id="theme" type="button" aria-label="%s">&#9788;</button><a href="%s" hreflang="%s" lang="%s">%s</a></div></div></header>'
            % (path(None, lang), l['tools'], nav, l['theme'], path(slug, other), other, other, l['other']))

def footer(lang):
    l = L[lang]
    return '<footer><div class="w"><p>%s</p><p><a href="%s">%s</a><a href="%s">%s</a><a href="%s">%s</a><a href="%s" rel="noopener">GitHub</a></p></div></footer>' % (
        l['foot'], path('privacy', lang), l['privacy'], path('about', lang), l['about'], path('contact', lang), l['contact'], REPO)

def html_doc(lang, slug, title, desc, body, script='', jsfiles='', asset=None):
    asset = asset or ('%s-%s' % (lang, slug or 'home'))
    os.makedirs('site/assets', exist_ok=True)
    open('site/assets/app.css', 'w').write(CSS); open('site/assets/theme.js', 'w').write(THEME_JS)
    open('site/assets/%s.js' % asset, 'w').write(COMMON_JS + script)
    other = 'ar' if lang == 'en' else 'en'
    hre = ''.join('<link rel="alternate" hreflang="%s" href="%s%s">' % (x, BASE, path(slug, x)) for x in ('en', 'ar')) + '<link rel="alternate" hreflang="x-default" href="%s%s">' % (BASE, path(slug, 'en'))
    gsc = '<meta name="google-site-verification" content="%s">' % GSC if GSC else ''
    full_title = title if len(title) > 40 else title + ' | ' + BRAND
    return f'''<!doctype html><html lang="{lang}" dir="{'rtl' if lang=='ar' else 'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">{gsc}
<title>{full_title}</title><meta name="description" content="{desc}"><link rel="canonical" href="{BASE}{path(slug, lang)}">{hre}
<meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:type" content="website"><meta property="og:locale" content="{'ar_AR' if lang=='ar' else 'en_US'}">
<meta name="color-scheme" content="light dark"><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%230b6bcb'/%3E%3Ctext x='16' y='22' font-size='16' text-anchor='middle' fill='white' font-family='sans-serif'%3E%26gt;_%3C/text%3E%3C/svg%3E"><script src="/assets/theme.js"></script><link rel="stylesheet" href="/assets/app.css"></head><body>{header(lang, slug)}<main><div class="w">{body}</div></main>{footer(lang)}{jsfiles}<script src="/assets/{asset}.js"></script><script src="/reg.js"></script></body></html>'''

def write(slug, lang, content):
    d = 'site' + path(slug, lang); os.makedirs(d, exist_ok=True); open(d + 'index.html', 'w', encoding='utf-8').write(content)

def tool_page(t, lang):
    d = TOOL[t][lang]; l = L[lang]
    form = d['form']
    if '%s' in form:
        btn = {'cidr': l['calc'], 'split': l['split'], 'cron': l['show'], 'jwt': l['dec']}.get(t, l['calc'])
        form = form % btn
    related = [x for x in TOOLS if x != t and CAT[x] == CAT[t]] + [x for x in TOOLS if x != t and CAT[x] != CAT[t]]
    rel = '<h2>%s</h2><div class="grid">%s</div>' % (l['related'], ''.join('<a class="t" href="%s"><b>%s</b><span>%s</span></a>' % (path(x, lang), TOOL[x][lang]['name'], TOOL[x][lang]['desc'].split('. ')[0]) for x in related[:4]))
    h1 = d['title'].split(':')[0] if lang == 'en' else d['name']
    body = '<h1>%s</h1><p class="lead">%s</p><div class="card">%s</div>%s%s' % (d['name'], d['desc'].split('. ')[0] + '.', form, d['body'], rel)
    jsonld = json.dumps({"@context": "https://schema.org", "@type": "WebApplication", "name": d['name'], "url": BASE + path(t, lang), "applicationCategory": "DeveloperApplication", "operatingSystem": "Any", "inLanguage": lang, "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"}}, ensure_ascii=False)
    body += '<script type="application/ld+json">%s</script>' % jsonld
    libs = '<script src="/lib.js"></script><script src="/lib2.js"></script>' + ('<script src="/yaml-tool.js"></script>' if t == 'yaml' else '')
    write(t, lang, html_doc(lang, t, d['title'], d['desc'], body, TOOL[t]['js'], libs))

def home(lang):
    l = L[lang]
    hd = {'en': ('Free Linux, networking and Kubernetes tools', 'Fast, private calculators and generators for sysadmins, SREs and DevOps engineers. Everything runs in your browser. English and Arabic.'),
          'ar': ('أدوات مجانية للينكس والشبكات وKubernetes', 'حاسبات ومولدات سريعة وخاصة لمديري الأنظمة ومهندسي SRE وDevOps. كل شيء يعمل داخل متصفحك. بالعربية والإنجليزية.')}[lang]
    secs = ''
    for c in CATS:
        items = [t for t in TOOLS if CAT[t] == c]
        secs += '<h2>%s</h2><div class="grid">%s</div>' % (CATS[c][lang], ''.join('<a class="t" href="%s"><b>%s</b><span>%s</span></a>' % (path(t, lang), TOOL[t][lang]['name'], TOOL[t][lang]['desc'].split('. ')[0]) for t in items))
    body = '<h1>%s</h1><p class="lead">%s</p>%s' % (hd[0], hd[1], secs)
    write(None, lang, html_doc(lang, None, hd[0], hd[1], body))

def policy(slug, lang):
    t, desc, b = PAGES[slug][lang]
    write(slug, lang, html_doc(lang, slug, t, desc, '<h1>%s</h1><div class="card">%s</div>' % (t, b)))

import subprocess
subprocess.run(['node', 'build-schemas.mjs'], check=True, stdout=subprocess.DEVNULL)
shutil.rmtree('site', ignore_errors=True); os.makedirs('site')
open('site/regex-worker.js','w').write("importScripts('/lib2.js');onmessage=function(e){var a=e.data;postMessage(DT2.regexTest(a[0],a[1],a[2],a[3]))};"); shutil.copy('lib.js', 'site/lib.js'); shutil.copy('lib2.js', 'site/lib2.js'); shutil.copy('vendor/yaml-tool.js', 'site/yaml-tool.js'); shutil.copytree('vendor/schemas', 'site/schemas')
urls = []
for lang in ('en', 'ar'):
    home(lang); urls.append(path(None, lang))
    for t in TOOLS: tool_page(t, lang); urls.append(path(t, lang))
    for p in PAGES: policy(p, lang); urls.append(path(p, lang))
open('site/404.html', 'w').write(html_doc('en', None, 'Page not found', 'This page does not exist.', '<h1>Page not found</h1><p class="lead">This page does not exist. Go to the <a href="/">home page</a> or the <a href="/ar/">Arabic home page</a>.</p>', asset='e404').replace('<head>', '<head><meta name="robots" content="noindex">', 1))
open('site/robots.txt', 'w').write("User-agent: *\nAllow: /\nSitemap: %s/sitemap.xml\n" % BASE)
def alt(u):
    slug = u.strip('/').replace('ar/', '', 1) if u.startswith('/ar') else u.strip('/')
    slug = slug.replace('ar', '', 1) if slug == 'ar' else slug
    return ''.join('<xhtml:link rel="alternate" hreflang="%s" href="%s%s"/>' % (x, BASE, path(slug or None, x)) for x in ('en', 'ar'))
open('site/sitemap.xml', 'w').write('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">' + ''.join('<url><loc>%s%s</loc><lastmod>%s</lastmod>%s</url>' % (BASE, u, TODAY, alt(u)) for u in urls) + '</urlset>')
SEC = "  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()\n  Cross-Origin-Opener-Policy: same-origin\n  Strict-Transport-Security: max-age=31536000\n  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'\n"
# Cloudflare Pages adds the headers of every matching rule, so a /* rule would also put the page CSP on /sw.js.
# The service worker needs its own CSP (connect-src 'self'), so the page rules list paths and leave /sw.js out.
PAGE_RULES = ['/', '/*/', '/404.html', '/assets/*', '/schemas/*', '/lib.js', '/lib2.js', '/yaml-tool.js', '/regex-worker.js', '/reg.js', '/robots.txt', '/sitemap.xml']
hdr = ''.join(r + '\n' + SEC for r in PAGE_RULES)
hdr += "/sw.js\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  Strict-Transport-Security: max-age=31536000\n  Content-Security-Policy: default-src 'none'; connect-src 'self'\n  Cache-Control: no-cache\n"
hdr = hdr.replace('/lib.js\n' + SEC, '/lib.js\n' + SEC + '  Cache-Control: public, max-age=3600\n').replace('/lib2.js\n' + SEC, '/lib2.js\n' + SEC + '  Cache-Control: public, max-age=3600\n')
open('site/_headers', 'w').write(hdr)
open('site/reg.js', 'w').write("if('serviceWorker' in navigator&&location.protocol!=='file:')addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})});")
import hashlib
files = []
for root, _, fs in os.walk('site'):
    for f in fs:
        p = os.path.join(root, f)[len('site'):]
        if p in ('/sw.js', '/_headers', '/robots.txt', '/sitemap.xml') or p.startswith('/schemas/'): continue
        files.append(p)
files.sort()
h = hashlib.sha256()
for p in files: h.update(p.encode()); h.update(open('site' + p, 'rb').read())
pre = [('/' if p == '/index.html' else p[:-10] if p.endswith('/index.html') else p) for p in files]
open('site/sw.js', 'w').write("var C='qdt-%s',A=%s;\nself.addEventListener('install',function(e){e.waitUntil(caches.open(C).then(function(c){return c.addAll(A.map(function(u){return new Request(u,{cache:'reload'})}))}).then(function(){return self.skipWaiting()}))});\nself.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(n){return n!==C}).map(function(n){return caches.delete(n)}))}).then(function(){return self.clients.claim()}))});\nself.addEventListener('fetch',function(e){var r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;e.respondWith(fetch(r).then(function(res){if(res.ok){var cp=res.clone();caches.open(C).then(function(c){c.put(r,cp)})}return res}).catch(function(){return caches.match(r).then(function(m){return m||caches.match(r,{ignoreSearch:true})})}))});\n" % (h.hexdigest()[:12], json.dumps(pre)))
print(len(urls), 'pages')
