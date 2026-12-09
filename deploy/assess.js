(function(){
var S={},timer=null,saveT=null;
var KL={quiz:'Quiz',formative:'Formative Assessment',end_unit:'End Unit Assessment',assessment:'Assessment',midterm:'Midterm Test',homework:'Homework',classwork:'Classwork',groupwork:'Groupwork',project:'Project'};
var LV={easy:'Easy',medium:'Medium',hard:'Hard'};
var WHY={notopen:'Ikizamini ntikaratangira.',closed:'Igihe cyo gukora iki kizamini cyararangiye.',locked:'Banza utsinde urwego rubanza.',max_attempts:'Wakoresheje inshuro zose wemerewe.',notfound:'Ikizamini nticyabonetse.',session:'Igihe cyawe cyarangiye. Ongera winjire.'};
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
      h+='<span class="mu">Gutsinda: '+a.pass_percent+'%'+(a.duration_minutes?' · Igihe: '+a.duration_minutes+' min':'')+(a.due_at?' · Gusoza: '+esc(fmt(a.due_at)):'')+' · Inshuro zisigaye: '+Math.max(left,0)+'</span><br>';
      if(r){
        if(r.status==='pending_review')h+='<span>⏳ Utegereje ko mwarimu akosora.</span><br>';
        else h+='<span>Amanota meza: <b>'+r.score+'/'+r.max_score+'</b> ('+r.percent+'%) · Grade <b>'+esc(r.grade)+'</b> · '+(r.passed?'✅ Watsinze':'❌ Ntiwatsinze')+'</span><br>';
      }
      if(!a.unlocked)h+='<span>🔒 Banza utsinde urwego rubanza.</span>';
      else if(!a.open_now)h+='<span>⛔ Ntikiboneka muri iki gihe.</span>';
      else if(a.in_progress)h+='<button class="pri" onclick="BYA.start(\''+a.id+'\')">Komeza</button>';
      else if(left>0)h+='<button class="pri" onclick="BYA.start(\''+a.id+'\')">'+(a.attempts_used?'Ongera ugerageze':'Tangira')+'</button>';
      else h+='<span>Wakoresheje inshuro zose.</span>';
      if(r&&r.attempt_id)h+=' <button onclick="BYA.result(\''+r.attempt_id+'\')">Reba ibisubizo</button>';
      h+='</div>';
    });
    h+='<button onclick="BYA.back()">Ahabanza</button></div>';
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
  var qs=d.questions.slice().sort(function(x,y){return String(x.id)<String(y.id)?-1:1});
  shufArr(qs,r);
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
  var h='<div class="card"><h2>'+esc(d.title)+'</h2>';
  if(d.ends_at)h+='<p><b>Igihe gisigaye: <span id="bya_t">…</span></b></p>';
  d.questions.forEach(function(q,i){
    var sv=S.saved[q.id];
    h+='<div style="margin:14px 0"><p><b>'+(i+1)+'.</b> '+esc(q.question)+' <span class="mu">('+q.marks+')</span></p>'+qimg(q.image_url);
    if(q.type==='mcq'){['a','b','c','d'].forEach(function(k){if(q[k])h+='<label style="display:block;margin:4px 0"><input type="radio" name="q_'+q.id+'" data-q="'+q.id+'" value="'+k.toUpperCase()+'"'+(String(sv).toUpperCase()===k.toUpperCase()?' checked':'')+' onchange="BYA.dirty()"> '+k.toUpperCase()+'. '+esc(q[k])+'</label>'})}
    else if(q.type==='truefalse'){[['true','Ukuri'],['false','Ikinyoma']].forEach(function(o){h+='<label style="display:block;margin:4px 0"><input type="radio" name="q_'+q.id+'" data-q="'+q.id+'" value="'+o[0]+'"'+(String(sv)===o[0]?' checked':'')+' onchange="BYA.dirty()"> '+o[1]+'</label>'})}
    else if(q.type==='fill')h+='<input data-q="'+q.id+'" value="'+esc(sv||'')+'" oninput="BYA.dirty()" style="width:100%;max-width:420px">';
    else h+='<textarea data-q="'+q.id+'" rows="5" oninput="BYA.dirty()" style="width:100%">'+esc(sv||'')+'</textarea>';
    h+='</div>';
  });
  h+='<button class="pri" onclick="BYA.submit()">Ohereza</button> <span id="bya_s" class="mu"></span></div>';
  S.render(h);
  if(d.ends_at){
    var end=new Date(d.ends_at).getTime();
    var tick=function(){var ms=end-Date.now(),el=document.getElementById('bya_t');if(!el){stop();return}
      if(ms<=0){el.textContent='0:00';stop();submit(true);return}
      var s=Math.floor(ms/1000);el.textContent=Math.floor(s/60)+':'+('0'+(s%60)).slice(-2)};
    tick();timer=setInterval(tick,1000);
  }
}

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
  if(saveT)clearTimeout(saveT);
  saveT=setTimeout(function(){
    var s=document.getElementById('bya_s');
    rpc('stu_save',{p_attempt:S.att,p_answers:collect()}).then(function(){if(s)s.textContent='✔ Byabitswe'}).catch(function(){if(s)s.textContent='Ntibyabitswe'});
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
  else h+='<p style="font-size:1.2em"><b>'+r.score+'/'+r.max_score+'</b> ('+r.percent+'%) · Grade <b>'+esc(r.grade)+'</b>'+(r.grade_label?' · '+esc(r.grade_label):'')+'<br>'+(r.passed?'✅ Watsinze':'❌ Ntiwatsinze (gutsinda: '+r.pass_percent+'%)')+'</p>';
  if(r.late)h+='<p class="mu">Wohereje igihe cyararenze; hakoreshejwe ibisubizo byabitswe.</p>';
  h+='<p class="mu">Inshuro zisigaye: '+r.attempts_left+'</p>';
  (r.review||[]).forEach(function(x,i){
    var ok=x.correct,ic=x.type==='open'?'📝':(ok?'✅':'❌');
    h+='<div style="border-top:1px solid #ddd;padding:8px 0"><b>'+(i+1)+'. '+ic+'</b> '+esc(x.question)+' <span class="mu">('+(x.got==null?'?':x.got)+'/'+x.max+')</span><br>'+qimg(x.image_url);
    h+='Igisubizo cyawe: '+esc(x.your_answer||'—')+'<br>';
    if(x.correct_answer)h+='Igisubizo cyiza: <b>'+esc(String(x.correct_answer).split('|').join(' / '))+'</b><br>';
    if(x.explanation)h+='<span class="mu">'+esc(x.explanation)+'</span>';
    h+='</div>';
  });
  h+='<p><button class="pri" onclick="BYA.list()">Ibizamini</button> <button onclick="BYA.back()">Ahabanza</button></p></div>';
  S.render(h);
}

window.BYA={
  student:function(o){S.sb=o.sb;S.token=o.token;S.render=o.render;S.back=function(){stop();o.back()};list()},
  list:list,start:start,submit:function(){submit(false)},result:result,dirty:dirty,
  back:function(){stop();S.back&&S.back()}
};
})();