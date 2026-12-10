(function(){
var S={},timer=null,saveT=null;
var LANG='en';try{LANG=localStorage.getItem('bya_lang')||'en'}catch(e){}
var RW={
"Ikizamini ntikaratangira.":"This assessment has not started yet.",
"Igihe cyo gukora iki kizamini cyararangiye.":"The time to take this assessment has ended.",
"Banza utsinde urwego rubanza.":"Pass the previous level first.",
"Wakoresheje inshuro zose wemerewe.":"You have used all the attempts allowed.",
"Wakoresheje inshuro zose.":"You have used all your attempts.",
"Ikizamini nticyabonetse.":"Assessment not found.",
"Igihe cyawe cyarangiye. Ongera winjire.":"Your session has expired. Please sign in again.",
"Habaye ikosa: ":"An error occurred: ",
"Nta kizamini kirategurwa kuri class yawe.":"No assessments have been set for your class yet.",
"Utegereje ko mwarimu akosora.":"Waiting for the teacher to mark.",
"Ntikiboneka muri iki gihe.":"Not available right now.",
"Ntibishobotse.":"Could not start the assessment.",
"Kanda umubare w'ikibazo ushaka guheraho.":"Click a question number to jump to it.",
"Ohereza ibisubizo? Ntuzongera kubihindura.":"Submit your answers? You will not be able to change them.",
"Ntibyoherejwe.":"Your answers were not submitted.",
"Ibibazo byo kwandika bitegereje mwarimu. Amanota yose azagaragara amaze gukosora.":"Written questions are waiting for the teacher. Your full score will appear after marking.",
"Wohereje igihe cyararenze; hakoreshejwe ibisubizo byabitswe.":"You submitted after the deadline; your saved answers were used.",
"Ntiwatsinze (gutsinda: ":"Failed (pass mark: ",
"Ishusho y'ikibazo":"Question image",
"Inshuro zisigaye: ":"Attempts left: ",
"Igisubizo cyawe: ":"Your answer: ",
"Igisubizo cyiza: ":"Correct answer: ",
"Igihe gisigaye: ":"Time left: ",
"Igihe cyose: ":"Total time: ",
"Igihe wamaze: ":"Time spent: ",
"Nta gihe cyagenwe":"No time limit",
"Amanota meza: ":"Best score: ",
"Ongera ugerageze":"Try again",
"Reba ibisubizo":"View results",
"Gutsinda: ":"Pass mark: ",
"Gusoza: ":"Due: ",
"Igihe: ":"Time: ",
"Ntiwatsinze":"Failed",
"Ntibyabitswe":"Not saved",
"Wasubije ":"Answered ",
"Amabwiriza":"Instructions",
"Byabitswe":"Saved",
"Watsinze":"Passed",
"Ibizamini":"Assessments",
"Ahabanza":"Home",
"Ikurikira":"Next",
"Komeza":"Continue",
"Tangira":"Start",
"Ohereza":"Submit",
"Ikinyoma":"False",
"Biraza":"Loading",
"Ibanza":"Previous",
"Subira":"Back",
"Ibindi":"Other",
"Ukuri":"True"
};
var RWK=Object.keys(RW).sort(function(a,b){return b.length-a.length});
function tx(s){if(LANG!=='en')return s;s=String(s);RWK.forEach(function(k){s=s.split(k).join(RW[k])});return s}
var alert=function(m){window.alert(tx(m))},confirm=function(m){return window.confirm(tx(m))};
var KL={quiz:'Quiz',formative:'Formative Assessment',end_unit:'End Unit Assessment',assessment:'Assessment',midterm:'Midterm Test',homework:'Homework',classwork:'Classwork',groupwork:'Groupwork',project:'Project'};
var LV={easy:'Easy',medium:'Medium',hard:'Hard'};
var WHY={notopen:'Ikizamini ntikaratangira.',closed:'Igihe cyo gukora iki kizamini cyararangiye.',locked:'Banza utsinde urwego rubanza.',max_attempts:'Wakoresheje inshuro zose wemerewe.',notfound:'Ikizamini nticyabonetse.',session:'Igihe cyawe cyarangiye. Ongera winjire.'};
var BLUE='#1565c0',RED='#c62828';
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function fmt(d){return d?new Date(d).toLocaleString():''}
function rpc(fn,args){args=args||{};args.p_token=S.token();return S.sb().rpc(fn,args).then(function(r){if(r.error)throw r.error;return r.data})}
function stop(){if(timer){clearInterval(timer);timer=null}if(saveT){clearTimeout(saveT);saveT=null}}
function fail(e){stop();S.render('<div class="card"><h2>📝 Ibizamini</h2><p>Habaye ikosa: '+esc(e&&e.message||e)+'</p><button class="pri" onclick="BYA.list()">Subira</button> <button onclick="BYA.back()">Ahabanza</button></div>')}

function list(){
  stop();
  S.render('<div class="card"><h2>📝 Ibizamini</h2><p class="mu">Biraza…</p></div>');
  rpc('stu_assessments').then(function(d){
    if(d===null){alert(WHY.session);S.back();return}
    if(!d.length){S.render('<div class="card"><h2>📝 Ibizamini</h2><p class="mu">Nta kizamini kirategurwa kuri class yawe.</p><button class="pri" onclick="BYA.back()">Ahabanza</button></div>');return}
    var h='<div class="card"><h2>📝 Ibizamini</h2>',unit=null;
    d.forEach(function(a){
      if(a.unit!==unit){unit=a.unit;h+='<h3 style="margin:14px 0 6px">'+esc(unit||'Ibindi')+'</h3>'}
      var left=a.max_attempts-a.attempts_used,r=a.result;
      h+='<div style="border:1px solid #ddd;border-radius:10px;padding:10px;margin:8px 0">';
      h+='<b>'+esc(a.title)+'</b> <span class="mu">('+esc(KL[a.kind]||a.kind)+(a.level?' · '+LV[a.level]:'')+')</span><br>';
      h+='<span class="mu">Gutsinda: '+a.pass_percent+'%'+((a.total_marks||(r&&r.max_score))?' ('+(Math.round(a.pass_percent*(a.total_marks||r.max_score))/100)+'/'+(a.total_marks||r.max_score)+')':'')+(a.duration_minutes?' · Igihe: '+a.duration_minutes+' min':'')+(a.due_at?' · Gusoza: '+esc(fmt(a.due_at)):'')+' · Inshuro zisigaye: '+Math.max(left,0)+'</span><br>';
      if(r){
        if(r.status==='pending_review')h+='<span>⏳ Utegereje ko mwarimu akosora.</span><br>';
        else h+='<span style="color:'+(r.passed?BLUE:RED)+'">Amanota meza: <b>'+r.score+'/'+r.max_score+'</b> ('+r.percent+'%) · Grade <b>'+esc(r.grade)+'</b> · '+(r.passed?'✅ Watsinze':'❌ Ntiwatsinze')+'</span><br>';
      }
      if(!a.unlocked)h+='<span>🔒 Banza utsinde urwego rubanza.</span>';
      else if(!a.open_now)h+='<span>⛔ Ntikiboneka muri iki gihe.</span>';
      else if(a.in_progress)h+='<button class="pri" onclick="BYA.start(\''+a.id+'\')">Komeza</button>';
      else if(left>0)h+='<button class="pri" onclick="BYA.start(\''+a.id+'\')">'+(a.attempts_used?'Ongera ugerageze':'Tangira')+'</button>';
      else h+='<span>Wakoresheje inshuro zose.</span>';
      if(r&&r.attempt_id)h+=' <button onclick="BYA.result(\''+r.attempt_id+'\')">Reba ibisubizo</button>';
      h+='</div>';
    });
    h+='<button onclick="BYA.back()">Ahabanza</button> <button onclick="BYA.lang()" style="float:right">\uD83C\uDF10 '+(LANG==='en'?'Kinyarwanda':'English')+'</button></div>';
    S.render(h);
  }).catch(fail);
}

function qimg(u){
  if(!u||!/^https?:\/\//.test(u))return'';
  return'<a href="'+esc(u)+'" target="_blank" rel="noopener"><img src="'+esc(u)+'" alt="Ishusho y\'ikibazo" style="display:block;max-width:100%;max-height:360px;margin:8px 0;border:1px solid #ddd;border-radius:6px"></a>';
}
function start(id){
  stop();
  S.render('<div class="card"><p class="mu">Biraza…</p></div>');
  rpc('stu_start',{p_assessment:id}).then(function(d){
    if(!d||!d.ok){alert(WHY[d&&d.why]||'Ntibishobotse.');list();return}
    quiz(d);
  }).catch(fail);
}

function rng(seed){var h=1779033703^seed.length;for(var i=0;i<seed.length;i++){h=Math.imul(h^seed.charCodeAt(i),3432918353);h=h<<13|h>>>19}
  return function(){h=Math.imul(h^(h>>>16),2246822507);h=Math.imul(h^(h>>>13),3266489909);h^=h>>>16;return(h>>>0)/4294967296}}
function shufArr(a,r){for(var i=a.length-1;i>0;i--){var j=Math.floor(r()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function shuffleQuiz(d){
  var r=rng(String(d.attempt_id)),map={},inv={},store={};
  var gs=[],gm={};
  d.questions.forEach(function(q){var k=q.stem&&String(q.stem).trim()?'s:'+String(q.stem).trim():'';if(k){if(!gm[k]){gm[k]=[];gs.push(gm[k])}gm[k].push(q)}else gs.push([q])});
  gs.sort(function(x,y){return String(x[0].id)<String(y[0].id)?-1:1});
  shufArr(gs,r);
  var qs=[].concat.apply([],gs);
  qs=qs.map(function(q){
    if(q.type!=='mcq')return q;
    var ks=['a','b','c','d'].filter(function(k){return q[k]}),o=shufArr(ks.slice(),r),n={},m={},iv={};
    for(var k in q)n[k]=q[k];
    ['a','b','c','d'].forEach(function(k){n[k]=null});
    o.forEach(function(ok,j){var dk='abcd'.charAt(j);n[dk]=q[ok];m[dk.toUpperCase()]=ok.toUpperCase();iv[ok.toUpperCase()]=dk.toUpperCase()});
    map[q.id]=m;inv[q.id]=iv;store[q.question]=iv;
    return n;
  });
  var sv={};
  Object.keys(S.saved||{}).forEach(function(id){var v=S.saved[id];sv[id]=(inv[id]&&inv[id][String(v).toUpperCase()])||v});
  S.saved=sv;S.map=map;S.revAtt=null;
  try{localStorage.setItem('bya_map_'+d.attempt_id,JSON.stringify(store))}catch(e){}
  d.questions=qs;return d;
}
function remapResult(r){
  var id=S.revAtt||S.att,st=null;
  try{st=JSON.parse(localStorage.getItem('bya_map_'+id)||'null')}catch(e){}
  if(!st||!r)return r;
  (r.review||[]).forEach(function(x){
    var iv=st[x.question];if(!iv)return;
    ['your_answer','correct_answer'].forEach(function(f){var v=String(x[f]||'').toUpperCase();if(iv[v])x[f]=iv[v]});
  });
  return r;
}
function quiz(d){
  S.att=d.attempt_id;S.saved=d.saved_answers||{};d=shuffleQuiz(d);
  S.qids=d.questions.map(function(q){return q.id});S.cur=0;
  var h='<div class="card"><h2>'+esc(d.title)+'</h2>';
  if(d.instructions&&String(d.instructions).trim())h+='<div style="background:#fff8e1;border:1px solid #f0d58a;border-radius:8px;padding:10px;margin:8px 0;white-space:pre-wrap"><b>\uD83D\uDCCB Amabwiriza</b><br>'+esc(d.instructions)+'</div>';
  h+='<div id="bya_tb" style="position:sticky;top:0;z-index:5;background:#fff;border:1px solid #ddd;border-radius:10px;padding:8px 12px;margin:8px 0"><b id="bya_tl"></b> <span id="bya_t" style="font-size:1.3em;font-weight:700"></span> <span id="bya_tt" class="mu"></span><div style="height:6px;background:#eee;border-radius:4px;margin-top:6px"><div id="bya_tp" style="height:6px;border-radius:4px;width:100%;background:#1e8e3e"></div></div></div>';
  h+='<p class="mu">Kanda umubare w\'ikibazo ushaka guheraho. <b id="bya_cnt"></b></p>';
  h+='<div id="bya_nav" style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0">'+d.questions.map(function(q,i){return'<button type="button" id="bya_nb'+i+'" onclick="BYA.go('+i+')">'+(i+1)+'</button>'}).join('')+'</div>';
  d.questions.forEach(function(q,i){
    var sv=S.saved[q.id];
    var st=q.stem&&String(q.stem).trim()?'<div style="background:#f5f7fa;border-left:4px solid #1e8e3e;border-radius:6px;padding:8px 10px;margin:6px 0;white-space:pre-wrap">'+esc(q.stem)+'</div>':'';
    h+='<div class="bya_q" id="bya_q'+i+'" style="margin:14px 0;display:'+(i?'none':'block')+'">'+st+(st?qimg(q.image_url):'')+'<p><b>'+(i+1)+'/'+d.questions.length+'.</b> '+(q.part?'<b>'+esc(q.part)+')</b> ':'')+esc(q.question)+' <span class="mu">('+q.marks+')</span></p>'+(st?'':qimg(q.image_url));
    if(q.type==='mcq'){['a','b','c','d'].forEach(function(k){if(q[k])h+='<label style="display:block;margin:4px 0"><input type="radio" name="q_'+q.id+'" data-q="'+q.id+'" value="'+k.toUpperCase()+'"'+(String(sv).toUpperCase()===k.toUpperCase()?' checked':'')+' onchange="BYA.dirty()"> '+k.toUpperCase()+'. '+esc(q[k])+'</label>'})}
    else if(q.type==='truefalse'){[['true','Ukuri'],['false','Ikinyoma']].forEach(function(o){h+='<label style="display:block;margin:4px 0"><input type="radio" name="q_'+q.id+'" data-q="'+q.id+'" value="'+o[0]+'"'+(String(sv)===o[0]?' checked':'')+' onchange="BYA.dirty()"> '+o[1]+'</label>'})}
    else if(q.type==='fill')h+='<input data-q="'+q.id+'" value="'+esc(sv||'')+'" oninput="BYA.dirty()" style="width:100%;max-width:420px">';
    else h+='<textarea data-q="'+q.id+'" rows="5" oninput="BYA.dirty()" style="width:100%">'+esc(sv||'')+'</textarea>';
    h+='</div>';
  });
  h+='<p><button type="button" id="bya_prev" onclick="BYA.step(-1)">\u25C0 Ibanza</button> <button type="button" id="bya_next" onclick="BYA.step(1)">Ikurikira \u25B6</button></p>';
  h+='<p><button class="pri" onclick="BYA.submit()">Ohereza</button> <span id="bya_s" class="mu"></span></p></div>';
  S.render(h);
  go(0);
  var started=Date.now(),dur=d.duration_minutes?d.duration_minutes*60000:0,end=d.ends_at?new Date(d.ends_at).getTime():0;
  var lb=document.getElementById('bya_tl'),tm=document.getElementById('bya_t'),tt=document.getElementById('bya_tt'),tp=document.getElementById('bya_tp');
  var fm=function(ms){var q=Math.max(0,Math.floor(ms/1000)),hh=Math.floor(q/3600),mm=Math.floor(q%3600/60);return(hh?hh+':'+('0'+mm).slice(-2):mm)+':'+('0'+(q%60)).slice(-2)};
  if(end){lb.textContent=tx('Igihe gisigaye: ');tt.textContent=tx('Igihe cyose: ')+d.duration_minutes+' min'}
  else{lb.textContent=tx('Igihe wamaze: ');tt.textContent=tx('Nta gihe cyagenwe');tp.parentNode.style.display='none'}
  var tick=function(){
    if(!document.getElementById('bya_t')){stop();return}
    if(end){
      var ms=end-Date.now();
      if(ms<=0){tm.textContent='0:00';stop();submit(true);return}
      tm.textContent=fm(ms);
      var pct=dur?Math.min(100,ms/dur*100):100,c=(pct<=10||ms<60000)?'#c62828':(pct<=25?'#ef6c00':'#1e8e3e');
      tp.style.width=pct+'%';tp.style.background=c;tm.style.color=c;
    }else tm.textContent=fm(Date.now()-started);
  };
  tick();timer=setInterval(tick,1000);
}
function navPaint(){
  if(!S.qids||!document.getElementById('bya_nav'))return;
  var a=collect(),done=0;
  S.qids.forEach(function(id,i){
    var b=document.getElementById('bya_nb'+i);if(!b)return;
    var ans=a[id]!=null&&String(a[id]).trim()!=='';if(ans)done++;
    var cur=i===S.cur;
    b.style.cssText='min-width:40px;height:40px;border-radius:8px;font-weight:700;cursor:pointer;border:2px solid '+(cur?'#0b5d2a':'#1e8e3e')+';background:'+(ans?'#1e8e3e':'#e6f4ea')+';color:'+(ans?'#fff':'#1e6b34')+';'+(cur?'box-shadow:0 0 0 3px #a8dab5;':'');
  });
  var c=document.getElementById('bya_cnt');if(c)c.textContent=tx('Wasubije ')+done+'/'+S.qids.length;
}
function go(i){
  if(!S.qids||i<0||i>=S.qids.length)return;
  S.cur=i;
  S.qids.forEach(function(_,j){var el=document.getElementById('bya_q'+j);if(el)el.style.display=j===i?'block':'none'});
  var p=document.getElementById('bya_prev'),n=document.getElementById('bya_next');
  if(p)p.disabled=i===0;if(n)n.disabled=i===S.qids.length-1;
  navPaint();
  var nav=document.getElementById('bya_nav');if(nav&&nav.scrollIntoView)nav.scrollIntoView({block:'nearest'});
}
function step(k){go((S.cur||0)+k)}

function collect(){
  var a={};
  document.querySelectorAll('[data-q]').forEach(function(el){
    var id=el.getAttribute('data-q');
    if(el.type==='radio'){if(el.checked)a[id]=(S.map&&S.map[id]&&S.map[id][el.value])||el.value}
    else if(el.value.trim())a[id]=el.value;
  });
  return a;
}
function dirty(){
  navPaint();
  if(saveT)clearTimeout(saveT);
  saveT=setTimeout(function(){
    var s=document.getElementById('bya_s');
    rpc('stu_save',{p_attempt:S.att,p_answers:collect()}).then(function(){if(s)s.textContent=tx('\u2714 Byabitswe')}).catch(function(){if(s)s.textContent=tx('Ntibyabitswe')});
  },1200);
}
function submit(auto){S.revAtt=null;
  if(!auto&&!confirm('Ohereza ibisubizo? Ntuzongera kubihindura.'))return;
  var a=collect();stop();
  rpc('stu_submit',{p_attempt:S.att,p_answers:a}).then(function(d){
    if(!d||!d.ok){alert(WHY[d&&d.why]||'Ntibyoherejwe.');list();return}
    showResult(d.result);
  }).catch(fail);
}
function result(id){S.revAtt=id;
  rpc('stu_result',{p_attempt:id}).then(function(r){if(!r){list();return}showResult(r)}).catch(fail);
}
function showResult(r){r=remapResult(r);
  stop();
  var h='<div class="card"><h2>'+esc(r.title)+'</h2>';
  if(r.status==='pending_review')h+='<p>⏳ Ibibazo byo kwandika bitegereje mwarimu. Amanota yose azagaragara amaze gukosora.</p>';
  else h+='<p style="font-size:1.2em;font-weight:600;color:'+(r.passed?BLUE:RED)+'"><b>'+r.score+'/'+r.max_score+'</b> ('+r.percent+'%) · Grade <b>'+esc(r.grade)+'</b>'+(r.grade_label?' · '+esc(r.grade_label):'')+'<br>'+(r.passed?'✅ Watsinze':'❌ Ntiwatsinze (gutsinda: '+r.pass_percent+'%'+(r.max_score?' = '+(Math.round(r.pass_percent*r.max_score)/100)+'/'+r.max_score:'')+')')+'</p>';
  if(r.late)h+='<p class="mu">Wohereje igihe cyararenze; hakoreshejwe ibisubizo byabitswe.</p>';
  h+='<p class="mu">Inshuro zisigaye: '+r.attempts_left+'</p>';
  (r.review||[]).forEach(function(x,i){
    var ok=x.correct,ic=x.type==='open'?'📝':(ok?'✅':'❌');
    h+='<div style="border-top:1px solid #ddd;padding:8px 0">'+(x.stem?'<div class="mu" style="white-space:pre-wrap;border-left:3px solid #ccc;padding-left:8px;margin:4px 0">'+esc(x.stem)+'</div>':'')+'<b>'+(i+1)+'. '+ic+'</b> '+(x.part?'<b>'+esc(x.part)+')</b> ':'')+esc(x.question)+' <span style="font-weight:600;color:'+(x.type==='open'?'#666':(x.correct?BLUE:RED))+'">('+(x.got==null?'?':x.got)+'/'+x.max+')</span><br>'+qimg(x.image_url);
    h+='Igisubizo cyawe: '+esc(x.your_answer||'—')+'<br>';
    if(x.correct_answer)h+='Igisubizo cyiza: <b>'+esc(String(x.correct_answer).split('|').join(' / '))+'</b><br>';
    if(x.explanation)h+='<span class="mu">'+esc(x.explanation)+'</span>';
    h+='</div>';
  });
  h+='<p><button class="pri" onclick="BYA.list()">Ibizamini</button> <button onclick="BYA.back()">Ahabanza</button></p></div>';
  S.render(h);
}

window.BYA={
  student:function(o){S.sb=o.sb;S.token=o.token;S.render=function(h){o.render(tx(h))};S.back=function(){stop();o.back()};list()},
  lang:function(){LANG=LANG==='en'?'rw':'en';try{localStorage.setItem('bya_lang',LANG)}catch(e){}list()},list:list,start:start,go:go,step:step,submit:function(){submit(false)},result:result,dirty:dirty,
  back:function(){stop();S.back&&S.back()}
};
})();