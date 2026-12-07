var rep=null;
var SCH={'github-actions':{n:'GitHub Actions workflow',s:'SchemaStore, commit a59b634, 2026-11-19',u:'https://github.com/SchemaStore/schemastore/blob/a59b634656384ee836defa8aab5fe3f0ff3718d5/src/schemas/json/github-workflow.json'},'kubernetes':{n:'Kubernetes 1.34 objects (Pod, Deployment, Service, ConfigMap, Ingress)',s:'yannh/kubernetes-json-schema, commit e62c03b, Kubernetes 1.34.12',u:'https://github.com/yannh/kubernetes-json-schema/tree/e62c03bd5a52fd34ff6ac28d083e2a300e0ae7c1/v1.34.12-standalone-strict'},'compose':{n:'Docker Compose',s:'compose-spec, commit 6b3a2a9, 2026-11-17',u:'https://github.com/compose-spec/compose-spec/blob/6b3a2a93e77c30ded1aa8264307e74d1208a6eae/schema/compose-spec.json'}};
function withSchema(m,cb){if(window.YTSchemas&&YTSchemas[m])return cb();var s=document.createElement('script');s.src='/schemas/'+m+'.js';s.onload=cb;s.onerror=function(){$('o').innerHTML+='<p class="err">'+T('Could not load the schema file.','تعذر تحميل ملف المخطط.')+'</p>'};document.head.appendChild(s)}
var K8S={Pod:'k8s-pod',Deployment:'k8s-deployment',Service:'k8s-service',ConfigMap:'k8s-configmap',Ingress:'k8s-ingress'},k8sSkip={};
function k8sKinds(v){var s={},re=/^kind:[ \t]*["']?([A-Za-z]+)/gm,x;while((x=re.exec(v)))s[x[1]]=1;return Object.keys(s)}
function k8sValidate(d){var k=d&&typeof d==='object'?d.kind:undefined,f=window.YTSchemas&&K8S[k]&&YTSchemas[K8S[k]];if(!f){k8sSkip[typeof k==='string'?k:'(no kind)']=1;k8sValidate.errors=null;return true}var ok=f(d);k8sValidate.errors=f.errors;return ok}
function prep(m,v,cb){if(m!=='kubernetes')return withSchema(m,cb);var need=k8sKinds(v).filter(function(k){return K8S[k]&&!(window.YTSchemas&&YTSchemas[K8S[k]])}),n=need.length;if(!n)return cb();need.forEach(function(k){var s=document.createElement('script');s.src='/schemas/'+K8S[k]+'.js';s.onload=function(){if(--n===0)cb()};s.onerror=function(){$('o').innerHTML+='<p class="err">'+T('Could not load the schema file.','تعذر تحميل ملف المخطط.')+'</p>'};document.head.appendChild(s)})}
function loc(e){return e.line?T('line ','سطر ')+e.line+(e.col?T(', column ',' عمود ')+e.col:''):''}
function lk(e){var t=esc(loc(e));return e.line?'<a href="#i" class="jl" data-l="'+e.line+'" data-c="'+(e.col||1)+'">'+t+'</a>':t}
function jump(l,c){var i=$('i'),t=i.value,p=0,k=1;while(k<l){var n=t.indexOf('\n',p);if(n<0)break;p=n+1;k++}var e=t.indexOf('\n',p);if(e<0)e=t.length;i.focus();i.setSelectionRange(p,e)}
$('o').addEventListener('click',function(ev){var a=ev.target.closest&&ev.target.closest('a.jl');if(!a)return;ev.preventDefault();jump(+a.getAttribute('data-l'),+a.getAttribute('data-c'))});
var gen=0;
function go(){var o=$('o'),v=$('i').value,r=YT.analyze(v),h='',my=++gen;rep=null;
if(r.error)h+='<p class="err">'+esc(r.error.message)+'</p>';
else if(r.ok)h+='<p class="ok">'+T('Valid YAML syntax. Documents: ','صياغة YAML صالحة. عدد المستندات: ')+r.docCount+'</p>';
else h+='<p class="err">'+T('Not valid YAML. Errors: ','YAML غير صالح. عدد الأخطاء: ')+r.errors.length+'</p>';
r.errors.slice(0,20).forEach(function(e){h+='<p class="err">'+lk(e)+': '+esc(e.message)+'</p>'});
r.warnings.slice(0,20).forEach(function(w){h+='<p class="warn">'+lk(w)+': '+esc(w.message)+'</p>'});
o.innerHTML=h;var m=$('m').value;
if(m&&r.ok)prep(m,v,function(){if(my!==gen||$('i').value!==v||$('m').value!==m)return;k8sSkip={};var sc=YT.schemaCheck(v,m==='kubernetes'?k8sValidate:YTSchemas[m]),I=SCH[m],hh='<p><b>'+T('Schema check: ','فحص المخطط: ')+esc(I.n)+'</b> ('+esc(I.s)+')</p>';
if(sc.error)hh+='<p class="err">'+esc(sc.error)+'</p>';
else if(sc.ok)hh+='<p class="ok">'+T('Matches the schema. This checks structure and types only, not whether the tool accepts the file at runtime.','يطابق المخطط. هذا يفحص البنية والأنواع فقط وليس قبول الأداة للملف وقت التشغيل.')+'</p>';
else{hh+='<p class="err">'+T('Schema errors: ','أخطاء المخطط: ')+sc.total+'</p>';sc.errors.slice(0,15).forEach(function(e){hh+='<p class="err">'+lk(e)+': '+esc(e.message)+'</p>'})}
var sk=Object.keys(k8sSkip);if(m==='kubernetes'&&sk.length)hh+='<p class="warn">'+T('Not checked (no bundled schema for this kind): ','لم يتم فحصها (لا يوجد مخطط لهذا النوع): ')+esc(sk.join(', '))+'</p>';hh+='<p><a href="'+I.u+'" rel="noopener">'+T('Schema source','مصدر المخطط')+'</a></p>';o.innerHTML=h+hh});
else if(m&&!r.ok&&!r.error)o.innerHTML+='<p class="warn">'+T('Schema check skipped until the syntax errors are fixed.','تم تخطي فحص المخطط حتى تصلح أخطاء الصياغة.')+'</p>'}
function show(h){$('o2').innerHTML=h}
$('j').onclick=function(){var r=YT.toJSON($('i').value);if(r.error)return show('<p class="err">'+esc(r.error)+'</p>');show((r.notes||[]).map(function(n){return '<p class="warn">'+esc(n)+'</p>'}).join('')+box('JSON',r.json,'c1'))};
$('r').onclick=function(){var v=$('i').value,r=YT.repair(v);if(r.error)return show('<p class="err">'+esc(r.error)+'</p>');
if(!r.changed)return show('<p class="ok">'+T('Nothing to repair automatically.','لا يوجد ما يمكن إصلاحه تلقائيا.')+'</p>'+(r.validAfter?'':'<p class="err">'+T('The input is still not valid YAML. Fix the listed errors by hand.','المدخل ما زال غير صالح. أصلح الأخطاء المعروضة يدويا.')+'</p>'));
rep=r.text;var h='<ul>'+r.steps.map(function(s){return '<li>'+esc(s.text)+(s.count>1?' ('+s.count+')':'')+'</li>'}).join('')+'</ul>';
if(r.semantics==='unchanged')h+='<p class="ok">'+T('The parsed data is identical before and after (checked).','البيانات المقروءة متطابقة قبل وبعد (تم التحقق).')+'</p>';
else if(r.semantics==='review')h+='<p class="warn">'+T('The input was not valid YAML. The fixed version is valid, but check that the structure is what you meant.','المدخل لم يكن YAML صالحا. النسخة المصلحة صالحة لكن تأكد أن البنية هي ما قصدته.')+'</p>';
else h+='<p class="err">'+T('Still not valid after these steps.','ما زال غير صالح بعد هذه الخطوات.')+'</p>';
h+=box(T('Changes (- removed, + added)','التغييرات (- محذوف، + مضاف)'),YT.diffLines(v,r.text,2),'c2')+'<button class="b" id="ap" type="button">'+T('Apply to the text box','طبّق على مربع النص')+'</button>';
show(h);$('ap').onclick=function(){$('i').value=rep;show('');go()}};
$('i').oninput=function(){show('');go()};$('m').onchange=go;go();
