(function(){
var T={qs:[],as:[],cnt:{},view:'q',att:[],names:{},imp:[],gb:null,newImg:null};
var KL={quiz:'Quiz',formative:'Formative Assessment',end_unit:'End Unit Assessment',midterm:'Midterm Test',homework:'Homework',classwork:'Classwork',groupwork:'Groupwork',project:'Project',assessment:'Assessment'};
var LVM={easy:1,medium:2,hard:3};
function g(i){return document.getElementById(i)}
function val(i){var e=g(i);return e?String(e.value).trim():''}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function sb(){return window.sbClient()}
function cn(){var c=window.C&&window.C();return c?c.name:''}
function box(h){var b=g('asm-box');if(b)b.innerHTML=h}
function iso(x){return x?new Date(x).toISOString():null}
function tf(x){x=String(x||'').trim().toLowerCase();if(/^(true|t|ukuri|yes|1)$/.test(x))return'true';if(/^(false|f|ikinyoma|no|0)$/.test(x))return'false';return''}
function err(e){box('<p><b>Error:</b> '+esc(e&&e.message||e)+'</p><button onclick="BYAT.load()">Try again</button>')}

/* ---------- IMAGES / GRAPHS ---------- */
var BUCKET='question-images';
function imgTag(u,w){
  return u?'<a href="'+esc(u)+'" target="_blank" rel="noopener"><img src="'+esc(u)+'" alt="Question image" style="display:block;max-width:'+(w||240)+'px;max-height:180px;margin:4px 0;border:1px solid #ddd;border-radius:6px"></a>':'';
}
function imgPath(u){
  var m=String(u||'').split('/'+BUCKET+'/');
  return m.length>1?decodeURIComponent(m[1].split('?')[0]):'';
}
function rmFile(u){
  var p=imgPath(u);
  if(p)sb().storage.from(BUCKET).remove([p]).then(function(){},function(){});
}
function upImg(f){
  if(!f)return Promise.reject(new Error('No file chosen.'));
  if(!/^image\//.test(f.type))return Promise.reject(new Error('Choose an image file (PNG, JPG, WEBP or GIF).'));
  if(f.size>5*1024*1024)return Promise.reject(new Error('Image is too large. Maximum is 5 MB.'));
  var ext=((f.name.split('.').pop()||'png').toLowerCase().replace(/[^a-z0-9]/g,''))||'png';
  var path=(cn().replace(/[^A-Za-z0-9]+/g,'_')||'class')+'/'+Date.now()+'-'+Math.random().toString(36).slice(2,8)+'.'+ext;
  return sb().storage.from(BUCKET).upload(path,f,{contentType:f.type,cacheControl:'3600'}).then(function(r){
    if(r.error)throw r.error;
    return sb().storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  });
}
function pickImg(inp){
  var f=inp.files&&inp.files[0],s=g('q_is');if(!f)return;
  s.textContent='Uploading image…';
  upImg(f).then(function(u){
    if(T.newImg&&T.newImg!==u)rmFile(T.newImg);
    T.newImg=u;
    g('q_ip').innerHTML=imgTag(u,200)+'<button onclick="BYAT.clrImg()">Remove image</button>';
    s.textContent='Image ready.';
  }).catch(function(e){s.textContent='Error: '+(e&&e.message||e)});
}
function clrImg(){
  if(T.newImg)rmFile(T.newImg);
  T.newImg=null;T.keepImg=null;
  var p=g('q_ip'),s=g('q_is'),f=g('q_img');
  if(p)p.innerHTML='';if(s)s.textContent='';if(f)f.value='';
}
function setImg(id,inp){
  var f=inp.files&&inp.files[0];if(!f)return;
  var q=T.qs.filter(function(x){return x.id===id})[0],old=q&&q.image_url;
  upImg(f).then(function(u){
    return sb().from('assessment_questions').update({image_url:u}).eq('id',id).then(function(r){
      if(r.error){rmFile(u);throw r.error}
      if(old)rmSaved(old,id);
      load();
    });
  }).catch(function(e){alert('Error: '+(e&&e.message||e))});
}
function rmImg(id){
  if(!confirm('Remove the image from this question?'))return;
  var q=T.qs.filter(function(x){return x.id===id})[0],old=q&&q.image_url;
  sb().from('assessment_questions').update({image_url:null}).eq('id',id).then(function(r){
    if(r.error){alert('Error: '+r.error.message);return}
    if(old)rmSaved(old,id);
    load();
  });
}

function html(){
  var h='<div class="card"><h2>📝 Assessments</h2>'+(window.pick?window.pick():'');
  if(!cn())return h+'<p class="mu">Please select a class first (or add one in Setup).</p></div>';
  h+='<div class="row"><button onclick="BYAT.v(\'q\')">Questions</button><button onclick="BYAT.v(\'a\')">Assessments</button><button class="pri" onclick="BYAT.v(\'na\')">+ New assessment</button><button onclick="BYAT.pdfView()">Upload PDF</button><button onclick="BYAT.v(\'g\')">📊 Gradebook</button></div>';
  h+='<div id="asm-box" style="margin-top:10px"><p class="mu">Loading…</p></div></div>';
  return h;
}
function load(){
  if(!cn())return;
  var n=cn();
  Promise.all([
    sb().from('assessment_questions').select('*').eq('class_name',n).order('unit').order('created_at'),
    sb().from('assessments').select('*').eq('class_name',n).order('created_at',{ascending:false})
  ]).then(function(r){
    if(r[0].error)throw r[0].error;if(r[1].error)throw r[1].error;
    T.qs=r[0].data;T.as=r[1].data;T.cnt={};
    var ids=T.as.map(function(a){return a.id});
    if(!ids.length)return {data:[]};
    return sb().from('assessment_items').select('assessment_id').in('assessment_id',ids);
  }).then(function(r){
    if(r&&r.error)throw r.error;
    ((r&&r.data)||[]).forEach(function(x){T.cnt[x.assessment_id]=(T.cnt[x.assessment_id]||0)+1});
    draw();
  }).catch(err);
}
function v(w){
  if(T.newImg){rmFile(T.newImg);T.newImg=null}
  T.keep=null;T.keepImg=null;T.view=w;draw();
}
function draw(){
  if(!g('asm-box'))return;
  if(T.view==='q')qView();else if(T.view==='a')aView();else if(T.view==='na')naView();else if(T.view==='g')gbView();
}

/* ---------- QUESTIONS ---------- */
var ROM=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV'];
function nextPart(p){
  p=String(p||'').trim();if(!p)return '';
  var i=ROM.indexOf(p.toUpperCase());
  if(i>=0&&i<ROM.length-1){var n=ROM[i+1];return p===p.toLowerCase()?n.toLowerCase():n}
  if(/^[a-y]$/i.test(p))return String.fromCharCode(p.charCodeAt(0)+1);
  if(/^\d+$/.test(p))return String(parseInt(p,10)+1);
  return p;
}
function applyKeep(){
  var k=T.keep;if(!k)return;
  function sv(id,v){var e=g(id);if(e&&v!=null)e.value=v}
  sv('q_u',k.unit);sv('q_l',k.level);sv('q_t',k.type);qt();sv('q_m',k.marks);sv('q_bk',k.book);sv('q_st',k.stem);sv('q_pt',k.part);
  var c=g('q_keep');if(c)c.checked=true;
  if(T.keepImg){g('q_ip').innerHTML=imgTag(T.keepImg,200)+'<button onclick="BYAT.clrKeep()">Do not reuse image</button>';g('q_is').textContent='The same image as the previous sub-question will be used.'}
}
function clrKeep(){T.keepImg=null;var p=g('q_ip'),s=g('q_is');if(p)p.innerHTML='';if(s)s.textContent=''}
function rmSaved(u,id){var used=T.qs.some(function(x){return x.id!==id&&x.image_url===u});if(!used)rmFile(u)}
function qForm(){
  return '<div class="row"><input id="q_u" placeholder="Unit (e.g. Unit 4)"><select id="q_l" onchange="BYAT.lvl()"><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select><select id="q_t" onchange="BYAT.qt()"><option value="mcq">Multiple choice (A-D)</option><option value="truefalse">True / False</option><option value="fill">Fill in the blank</option><option value="open">Written answer (open)</option></select><input id="q_m" type="number" step="0.5" min="0" value="1" style="width:80px" title="Marks"></div>'
   +'<textarea id="q_st" rows="2" placeholder="Shared passage or instruction for a group of sub-questions (optional), e.g. Choose the best answer and circle the letter." style="width:100%"></textarea>'
   +'<div class="row"><input id="q_pt" placeholder="Part label (optional): I, II, a, b, 2(i)" style="max-width:280px"> <label class="mu"><input type="checkbox" id="q_keep"> Keep the shared text and image for the next sub-question</label></div>'
   +'<textarea id="q_q" rows="3" placeholder="Question" style="width:100%"></textarea>'
   +'<div class="row"><label class="mu">🖼 Image or graph (optional, max 5 MB) <input type="file" id="q_img" accept="image/*" onchange="BYAT.pickImg(this)"></label> <span id="q_is" class="mu"></span></div><div id="q_ip"></div>'
   +'<div id="q_o"><input id="q_a" placeholder="Option A"> <input id="q_b" placeholder="Option B"> <input id="q_c" placeholder="Option C"> <input id="q_d" placeholder="Option D"></div>'
   +'<div class="row"><input id="q_k" placeholder="Correct answer: A/B/C/D"><input id="q_bk" placeholder="Library book (optional)"></div>'
   +'<textarea id="q_e" rows="2" placeholder="Explanation shown after submission (optional)" style="width:100%"></textarea>'
   +'<p><button class="pri" onclick="BYAT.saveQ()">Save question</button> <span id="q_s" class="mu"></span></p>';
}
function qView(){
  var h='<h3>Add a question</h3>'+qForm();
  h+='<h3>Upload questions (CSV)</h3><p class="mu">Columns: class, unit, level, type, question, A, B, C, D, correct, marks, explanation, book. Types: mcq, truefalse, fill, open. For fill, separate accepted answers with |. In Excel use Save As, then CSV. To attach pictures later, use the Add image button on each question below.</p>';
  h+='<button onclick="BYAT.tpl()">Download template</button> <input type="file" id="aq_f" accept=".csv,text/csv,text/plain" onchange="BYAT.csv(this)"><div id="aq_p"></div>';
  h+='<h3>Questions for '+esc(cn())+' ('+T.qs.length+')</h3>';
  if(!T.qs.length)h+='<p class="mu">No questions yet.</p>';
  T.qs.forEach(function(q){
    h+='<div style="border-top:1px solid #ddd;padding:6px 0"><span class="mu">'+esc(q.unit)+' · '+esc(q.level)+' · '+esc(q.qtype)+' · '+q.marks+' marks'+(q.image_url?' · 🖼':'')+'</span><br>'+(q.stem?'<div class="mu" style="font-style:italic;white-space:pre-wrap">'+esc(q.stem.slice(0,140))+'</div>':'')+(q.part_label?'<b>'+esc(q.part_label)+')</b> ':'')+esc(q.question.slice(0,180))
      +imgTag(q.image_url,200)
      +' <button onclick="BYAT.delQ(\''+q.id+'\')">Delete</button> '
      +'<label class="mu" style="cursor:pointer">'+(q.image_url?'🔄 Change image':'🖼 Add image')+' <input type="file" accept="image/*" style="display:none" onchange="BYAT.setImg(\''+q.id+'\',this)"></label>'
      +(q.image_url?' <button onclick="BYAT.rmImg(\''+q.id+'\')">Remove image</button>':'')
      +'</div>';
  });
  box(h);
  applyKeep();
}
function lvl(){var l=val('q_l'),m=g('q_m');if(m)m.value=LVM[l]||1}
function qt(){
  var t=val('q_t'),o=g('q_o'),k=g('q_k');if(!o||!k)return;
  o.style.display=t==='mcq'?'block':'none';
  k.placeholder=t==='mcq'?'Correct answer: A/B/C/D':t==='truefalse'?'Correct answer: true or false':t==='fill'?'Accepted answers (separate with |)':'Model answer';
}
function buildQ(o,rowNo){
  var e=[],t=(o.type||'').toLowerCase(),l=(o.level||'').toLowerCase();
  if(!o.unit)e.push('unit is missing');
  if(!LVM[l])e.push('level must be easy, medium or hard');
  if(['mcq','truefalse','fill','open'].indexOf(t)<0)e.push('type must be mcq, truefalse, fill or open');
  if(!o.question)e.push('question is missing');
  var m=parseFloat(o.marks);if(isNaN(m)||m<0)m=LVM[l]||1;
  var r={class_name:o.cls||cn(),unit:o.unit,level:l,qtype:t,book_ref:o.book||null,question:o.question,
    option_a:o.a||null,option_b:o.b||null,option_c:o.c||null,option_d:o.d||null,
    correct_answer:null,model_answer:null,marks:m,explanation:o.explanation||null,image_url:o.image||null,stem:o.stem||null,part_label:o.part||null};
  if(t==='mcq'){var k=(o.correct||'').toUpperCase();if(!/^[ABCD]$/.test(k))e.push('correct must be A, B, C or D');else if(!r['option_'+k.toLowerCase()])e.push('option '+k+' is empty');if(!r.option_a||!r.option_b)e.push('at least A and B are required');r.correct_answer=k}
  else if(t==='truefalse'){var x=tf(o.correct);if(!x)e.push('correct must be true or false');r.correct_answer=x}
  else if(t==='fill'){if(!o.correct)e.push('correct answer is missing');r.correct_answer=o.correct||null}
  else{r.model_answer=o.correct||o.explanation||null}
  return {row:r,errors:e,line:rowNo};
}
function saveQ(){
  var o={unit:val('q_u'),level:val('q_l'),type:val('q_t'),question:val('q_q'),a:val('q_a'),b:val('q_b'),c:val('q_c'),d:val('q_d'),correct:val('q_k'),marks:val('q_m'),explanation:val('q_e'),book:val('q_bk'),stem:val('q_st'),part:val('q_pt'),image:T.newImg||T.keepImg||null};
  var b=buildQ(o,0),s=g('q_s');
  if(b.errors.length){s.textContent=b.errors.join('; ');return}
  s.textContent='Saving…';
  sb().from('assessment_questions').insert(b.row).then(function(r){
    if(r.error){s.textContent='Error: '+r.error.message;return}
    var kp=g('q_keep')&&g('q_keep').checked;
    T.keep=kp?{stem:o.stem,part:nextPart(o.part),unit:o.unit,level:o.level,type:o.type,marks:o.marks,book:o.book}:null;
    T.keepImg=kp?(o.image||null):null;
    T.newImg=null;
    load();
  });
}
function delQ(id){
  if(!confirm('Delete this question?'))return;
  var q=T.qs.filter(function(x){return x.id===id})[0],old=q&&q.image_url;
  sb().from('assessment_questions').delete().eq('id',id).then(function(r){
    if(r.error){alert(/foreign|violates/i.test(r.error.message)?'This question is used in an assessment. Remove it from the assessment or delete the assessment first.':'Error: '+r.error.message);return}
    if(old)rmSaved(old,id);
    load();
  });
}
function tpl(){
  var t='class,unit,level,type,question,A,B,C,D,correct,marks,explanation,book\n'
   +cn()+',Unit 4,easy,mcq,What is pressure?,Force,Force per unit area,Temperature,Weight,B,1,Pressure is force acting on a unit area,Physics\n'
   +cn()+',Unit 4,easy,truefalse,Pressure increases when the area decreases.,,,,,true,1,,\n'
   +cn()+',Unit 4,medium,fill,The SI unit of pressure is ____,,,,,pascal|Pa,2,,\n'
   +cn()+',Unit 4,hard,open,Explain how a hydraulic press works.,,,,,Model answer here,5,,\n';
  var a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+t],{type:'text/csv'}));a.download='assessment-questions-template.csv';document.body.appendChild(a);a.click();a.remove();
}
function parseCSV(t){
  t=t.replace(/^\uFEFF/,'');
  var first=t.split(/\r?\n/)[0]||'',d=(first.split(';').length>first.split(',').length)?';':',';
  var rows=[],r=[],f='',q=false,i,c;
  for(i=0;i<t.length;i++){c=t[i];
    if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"')q=true;
    else if(c===d){r.push(f);f=''}
    else if(c==='\n'){r.push(f);rows.push(r);r=[];f=''}
    else if(c!=='\r')f+=c;
  }
  if(f!==''||r.length){r.push(f);rows.push(r)}
  return rows.filter(function(x){return x.some(function(y){return String(y).trim()!==''})});
}
function csv(inp){
  var f=inp.files&&inp.files[0],p=g('aq_p');if(!f)return;
  var fr=new FileReader();
  fr.onload=function(){
    var rows=parseCSV(String(fr.result)),h=(rows.shift()||[]).map(function(x){return String(x).trim().toLowerCase()});
    var ok=[],bad=[];
    rows.forEach(function(r,i){
      var o={};h.forEach(function(k,j){o[k]=String(r[j]==null?'':r[j]).trim()});
      var b=buildQ({cls:o['class'],unit:o.unit,level:o.level,type:o.type,question:o.question,a:o.a,b:o.b,c:o.c,d:o.d,correct:o.correct,marks:o.marks,explanation:o.explanation,book:o.book,image:o.image_url||''},i+2);
      if(b.errors.length)bad.push('Row '+b.line+': '+b.errors.join('; '));else ok.push(b.row);
    });
    T.imp=ok;
    var s='<p><b>'+ok.length+'</b> valid, <b>'+bad.length+'</b> with errors.</p>';
    if(bad.length)s+='<div class="mu">'+bad.slice(0,10).map(esc).join('<br>')+(bad.length>10?'<br>…':'')+'</div>';
    if(ok.length)s+='<p><button class="pri" onclick="BYAT.doImport()">Confirm and import '+ok.length+' questions</button></p>';
    p.innerHTML=s;
  };
  fr.readAsText(f,'UTF-8');
}
function doImport(){
  var p=g('aq_p'),rows=T.imp.slice();if(!rows.length)return;
  p.innerHTML='<p class="mu">Importing…</p>';
  var chunks=[];while(rows.length)chunks.push(rows.splice(0,100));
  (function next(i){
    if(i>=chunks.length){T.imp=[];load();return}
    sb().from('assessment_questions').insert(chunks[i]).then(function(r){
      if(r.error){p.innerHTML='<p><b>Error:</b> '+esc(r.error.message)+' (some rows may already be imported)</p>';return}
      next(i+1);
    });
  })(0);
}

/* ---------- ASSESSMENTS ---------- */
function aView(){
  var h='<h3>Assessments for '+esc(cn())+'</h3>';
  if(!T.as.length)h+='<p class="mu">No assessments yet.</p>';
  T.as.forEach(function(a){
    h+='<div style="border:1px solid #ddd;border-radius:10px;padding:10px;margin:8px 0"><b>'+esc(a.title)+'</b> <span class="mu">('+esc(KL[a.kind]||a.kind)+(a.unit?' · '+esc(a.unit):'')+' · '+(a.level?a.level:'Mixed')+')</span><br>';
    h+='<span class="mu">Questions: '+(T.cnt[a.id]||0)+' · Pass mark: '+a.pass_percent+'%'+(a.total_marks?' ('+(Math.round(a.pass_percent*a.total_marks)/100)+'/'+a.total_marks+')':'')+' · Attempts: '+a.max_attempts+(a.total_marks?' · Out of: '+a.total_marks:'')+(a.duration_minutes?' · '+a.duration_minutes+' min':'')+(a.due_at?' · Due: '+esc(new Date(a.due_at).toLocaleString()):'')+'</span><br>';
    h+=(a.published?'✅ Published (students can see it)':'⏸ Not published')+'<br>';
    h+='<button onclick="BYAT.pub(\''+a.id+'\','+(!a.published)+')">'+(a.published?'Unpublish':'Publish')+'</button> <button onclick="BYAT.share(\''+a.id+'\')">Share</button> <button onclick="BYAT.res(\''+a.id+'\')">Results</button> <button onclick="BYAT.delA(\''+a.id+'\')">Delete</button></div>';
  });
  box(h);
}
function pub(id,on){
  if(on&&!(T.cnt[id]>0)){alert('This assessment has no questions.');return}
  sb().from('assessments').update({published:on}).eq('id',id).then(function(r){if(r.error)alert('Error: '+r.error.message);load()});
}
function share(id){
  var a=T.as.filter(function(x){return x.id===id})[0];if(!a)return;
  if(!a.published){alert('Publish it first, then share.');return}
  var msg=a.title+' ('+(KL[a.kind]||a.kind)+') - '+cn()+'\nOpen: '+location.origin+location.pathname
    +'\nLog in with your student number and open Assessments.'
    +(a.due_at?'\nDue: '+new Date(a.due_at).toLocaleString():'');
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(msg).then(function(){alert('Copied. Paste it in WhatsApp or a notice.')},function(){prompt('Copy this:',msg)});
  }else prompt('Copy this:',msg);
}
function delA(id){
  if(!confirm('Delete this assessment and ALL student results for it?'))return;
  sb().from('assessments').delete().eq('id',id).then(function(r){if(r.error)alert('Error: '+r.error.message);load()});
}
function naView(){
  var units=[];T.qs.forEach(function(q){if(units.indexOf(q.unit)<0)units.push(q.unit)});
  var h='<h3>New assessment</h3>';
  if(!T.qs.length){box(h+'<p class="mu">Add or upload questions first (Questions tab).</p>');return}
  h+='<div class="row"><input id="a_t" placeholder="Title (e.g. Quiz 1)"><select id="a_k">'+Object.keys(KL).filter(function(k){return k!=='assessment'}).map(function(k){return'<option value="'+k+'">'+KL[k]+'</option>'}).join('')+'</select></div>';
  h+='<p><b>Units</b> <span class="mu">(tick one or more)</span> <a href="#" onclick="BYAT.allU(true);return false">Select all</a> · <a href="#" onclick="BYAT.allU(false);return false">Clear</a></p>';
  h+='<div class="row" id="a_us">'+units.map(function(u,i){return'<label style="margin-right:12px"><input type="checkbox" class="a_ub" value="'+esc(u)+'"'+(i===0?' checked':'')+' onchange="BYAT.refPick()"> '+esc(u)+'</label>'}).join('')+'</div>';
  h+='<div class="row"><select id="a_l" onchange="BYAT.refPick()"><option value="">Mixed (easy + medium + hard)</option><option value="easy">Easy only</option><option value="medium">Medium only</option><option value="hard">Hard only</option></select></div>';
  h+='<div class="row"><label class="mu">Pass mark (marks) <input id="a_pm" type="number" step="0.5" min="0" placeholder="e.g. 5" style="width:80px"></label><label class="mu">or Pass mark % <input id="a_p" type="number" value="50" style="width:70px"></label><label class="mu">Attempts <input id="a_n" type="number" value="3" min="1" style="width:60px"></label><label class="mu">Total marks (blank = sum of questions) <input id="a_tm" type="number" style="width:80px"></label></div>';
  h+='<div class="row"><select id="a_sp"><option value="best">Record best score</option><option value="latest">Record latest score</option></select><label class="mu">Time limit in minutes (blank = none) <input id="a_d" type="number" style="width:80px"></label></div>';
  h+='<div class="row"><label class="mu">Opens <input id="a_o" type="datetime-local"></label><label class="mu">Due <input id="a_e" type="datetime-local"></label></div>';
  h+='<p><b>Instructions for students</b> <span class="mu">(optional, shown at the top of the assessment)</span></p><textarea id="a_i" rows="4" placeholder="e.g. Answer all questions. Show your working." style="width:100%"></textarea>';
  h+='<p><b>Select questions:</b></p><div id="a_qs"></div>';
  h+='<p><button onclick="BYAT.saveA(false)">💾 Save only</button> <button class="pri" onclick="BYAT.saveA(true)">🚀 Save and Publish</button> <span id="a_s" class="mu"></span></p>';
  box(h);refPick();
}
function selU(){return [].slice.call(document.querySelectorAll('.a_ub')).filter(function(c){return c.checked}).map(function(c){return c.value})}
function allU(on){[].slice.call(document.querySelectorAll('.a_ub')).forEach(function(c){c.checked=on});refPick()}
function refPick(){
  var us=selU(),l=val('a_l'),el=g('a_qs');if(!el)return;
  if(!us.length){el.innerHTML='<p class="mu">Tick at least one unit.</p>';return}
  var qs=T.qs.filter(function(q){return us.indexOf(q.unit)>=0&&(!l||q.level===l)});
  if(!qs.length){el.innerHTML='<p class="mu">No questions for the selected unit(s) and level.</p>';return}
  el.innerHTML='<p class="mu">'+qs.length+' questions available</p>'+qs.map(function(q){return'<label style="display:block;margin:3px 0"><input type="checkbox" class="a_cb" value="'+q.id+'" checked> <span class="mu">['+esc(q.unit)+' · '+q.level+' · '+q.qtype+' · '+q.marks+(q.image_url?' · 🖼':'')+']</span> '+(q.part_label?esc(q.part_label)+') ':'')+(q.stem?'<i class="mu">['+esc(q.stem.slice(0,40))+'...] </i>':'')+esc(q.question.slice(0,120))+'</label>'}).join('');
}
function saveA(publish){
  var s=g('a_s'),ids=[].slice.call(document.querySelectorAll('.a_cb')).filter(function(c){return c.checked}).map(function(c){return c.value});
  if(!val('a_t')){s.textContent='Enter a title.';return}
  if(!selU().length){s.textContent='Tick at least one unit.';return}
  if(!ids.length){s.textContent='Select at least one question.';return}
  var tot=val('a_tm')?parseFloat(val('a_tm')):ids.reduce(function(sum,id){var qq=T.qs.filter(function(x){return x.id===id})[0];return sum+(qq?Number(qq.marks)||0:0)},0);
  var pp=parseFloat(val('a_p'))||50;
  if(val('a_pm')){var pmv=parseFloat(val('a_pm'));if(isNaN(pmv)||pmv<0||!tot||pmv>tot){s.textContent='Pass mark must be between 0 and '+tot+'.';return}pp=Math.round(pmv/tot*1000)/10}
  var row={title:val('a_t'),kind:val('a_k'),class_name:cn(),unit:selU().join(', '),level:val('a_l')||null,
    pass_percent:pp,max_attempts:parseInt(val('a_n'),10)||3,score_policy:val('a_sp'),
    total_marks:val('a_tm')?parseFloat(val('a_tm')):null,duration_minutes:val('a_d')?parseInt(val('a_d'),10):null,
    opens_at:iso(val('a_o')),due_at:iso(val('a_e')),instructions:val('a_i')||null,published:!!publish};
  s.textContent='Saving…';
  sb().from('assessments').insert(row).select('id').single().then(function(r){
    if(r.error)throw r.error;
    var id=r.data.id;
    return sb().from('assessment_items').insert(ids.map(function(q,i){return{assessment_id:id,question_id:q,position:i}})).then(function(x){
      if(x.error){return sb().from('assessments').delete().eq('id',id).then(function(){throw x.error})}
      T.view='a';load();
    });
  }).catch(function(e){s.textContent='Error: '+(e&&e.message||e)});
}

/* ---------- RESULTS AND MARKING ---------- */
function res(id){
  T.view='r';box('<p class="mu">Loading…</p>');
  Promise.all([
    sb().from('assessment_attempts').select('*').eq('assessment_id',id).in('status',['submitted','pending_review']).order('submitted_at',{ascending:false}),
    sb().rpc('teacher_students',{p_class:cn()})
  ]).then(function(r){
    if(r[0].error)throw r[0].error;
    T.att=r[0].data;T.names={};
    if(!r[1].error)(r[1].data||[]).forEach(function(s){T.names[s.id]=s.name+' ('+s.code+')'});
    var a=T.as.filter(function(x){return x.id===id})[0]||{};
    var h='<h3>'+esc(a.title||'')+' – results</h3><button onclick="BYAT.v(\'a\')">← Back</button>';
    if(!T.att.length)h+='<p class="mu">No student has submitted yet.</p>';
    else{
      h+='<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse"><tr><th align="left">Student</th><th>#</th><th>Score</th><th>%</th><th>Grade</th><th></th></tr>';
      T.att.forEach(function(t){
        h+='<tr style="border-top:1px solid #ddd"><td>'+esc(T.names[t.student_id]||('ID '+t.student_id))+'</td><td align="center">'+t.attempt_no+'</td>';
        if(t.status==='pending_review')h+='<td colspan="3" align="center">⏳ Waiting for marking</td><td><button class="pri" onclick="BYAT.grade(\''+t.id+'\')">Mark</button></td>';
        else h+='<td align="center">'+t.score+'/'+t.max_score+'</td><td align="center">'+t.percent+'</td><td align="center"><b>'+esc(t.grade)+'</b> '+(t.passed?'✅':'❌')+'</td><td>'+(t.marks_detail&&t.marks_detail.some(function(d){return d.type==='open'})?'<button onclick="BYAT.grade(\''+t.id+'\')">Edit marks</button>':'')+'</td>';
        h+='</tr>';
      });
      h+='</table></div>';
    }
    T.aid=id;box(h);
  }).catch(err);
}
function grade(attId){
  var t=T.att.filter(function(x){return x.id===attId})[0];if(!t)return;
  var qm={};T.qs.forEach(function(q){qm[q.id]=q});
  var h='<h3>Mark: '+esc(T.names[t.student_id]||('ID '+t.student_id))+'</h3><button onclick="BYAT.res(\''+T.aid+'\')">← Back</button>';
  (t.marks_detail||[]).filter(function(d){return d.type==='open'}).forEach(function(d,i){
    var q=qm[d.question_id]||{};
    h+='<div style="border-top:1px solid #ddd;padding:8px 0"><b>'+(i+1)+'.</b> '+esc(q.question||'(question deleted)')+imgTag(q.image_url,260)+'<br><span class="mu">Student answer:</span><br><div style="background:#f6f6f6;padding:6px;white-space:pre-wrap">'+esc(d.answer||'—')+'</div>';
    if(q.model_answer)h+='<span class="mu">Model answer:</span> '+esc(q.model_answer)+'<br>';
    h+='Marks: <input type="number" min="0" max="'+d.max+'" step="0.5" class="gm" data-q="'+d.question_id+'" value="'+(d.got==null?'':d.got)+'" style="width:80px"> / '+d.max+'</div>';
  });
  h+='<p><button class="pri" onclick="BYAT.saveG(\''+attId+'\')">Save marks</button> <span id="g_s" class="mu"></span></p>';
  box(h);
}
function saveG(attId){
  var m={};document.querySelectorAll('.gm').forEach(function(e){m[e.getAttribute('data-q')]=parseFloat(e.value)||0});
  var s=g('g_s');s.textContent='Saving…';
  sb().rpc('teacher_grade_open',{p_attempt:attId,p_marks:m}).then(function(r){
    if(r.error){s.textContent='Error: '+r.error.message;return}
    if(r.data&&r.data.ok===false){s.textContent='Could not save.';return}
    res(T.aid);
  });
}

/* ---------- GRADEBOOK ---------- */
function gbView(){
  var list=T.as.slice().reverse();
  if(!list.length){box('<h3>Gradebook</h3><p class="mu">No assessments yet.</p>');return}
  box('<p class="mu">Loading…</p>');
  var ids=list.map(function(a){return a.id}),pol={};
  list.forEach(function(a){pol[a.id]=a.score_policy});
  Promise.all([
    sb().from('assessment_attempts').select('assessment_id,student_id,status,percent,grade,passed,score,max_score,submitted_at').in('assessment_id',ids).in('status',['submitted','pending_review']),
    sb().rpc('teacher_students',{p_class:cn()})
  ]).then(function(r){
    if(r[0].error)throw r[0].error;if(r[1].error)throw r[1].error;
    var best={};
    r[0].data.forEach(function(t){
      var k=t.student_id+'|'+t.assessment_id,o=best[k];
      if(t.status==='pending_review'){if(!o)best[k]={pending:true};return}
      if(!o||o.pending){best[k]=t;return}
      if(pol[t.assessment_id]==='latest'){if(t.submitted_at>o.submitted_at)best[k]=t}
      else if(Number(t.percent)>Number(o.percent))best[k]=t;
    });
    T.gb={st:r[1].data||[],best:best,list:list};
    var h='<h3>Gradebook – '+esc(cn())+'</h3><p class="mu">Scores are recorded automatically when students submit.</p><p><button onclick="BYAT.gbCsv()">Export CSV</button> <button class="pri" onclick="BYAT.gbSync()">Sync to Marks</button></p>';
    if(!T.gb.st.length){box(h+'<p class="mu">No students with login numbers yet. Issue them in the Students tab.</p>');return}
    h+='<div style="overflow-x:auto"><table style="border-collapse:collapse;min-width:100%"><tr><th align="left">Student</th>'+list.map(function(a){return'<th style="padding:4px 8px"><span title="'+esc(KL[a.kind]||a.kind)+'">'+esc(a.title)+'</span><br><span class="mu">'+esc(KL[a.kind]||a.kind)+'</span></th>'}).join('')+'<th>Average</th></tr>';
    T.gb.st.forEach(function(s){
      var sum=0,n=0;
      h+='<tr style="border-top:1px solid #ddd"><td style="padding:4px 8px;white-space:nowrap">'+esc(s.name)+'</td>';
      list.forEach(function(a){
        var b=best[s.id+'|'+a.id];
        if(!b)h+='<td align="center" class="mu">–</td>';
        else if(b.pending)h+='<td align="center">⏳</td>';
        else{sum+=Number(b.percent);n++;h+='<td align="center">'+b.percent+'% <b>'+esc(b.grade)+'</b></td>'}
      });
      h+='<td align="center"><b>'+(n?Math.round(sum/n*10)/10+'%':'–')+'</b></td></tr>';
    });
    h+='</table></div>';
    box(h);
  }).catch(err);
}
function gbCsv(){
  var d=T.gb;if(!d)return;
  function q(x){return '"'+String(x==null?'':x).replace(/"/g,'""')+'"'}
  var head=['Name','Code'];d.list.forEach(function(a){head.push(a.title+' ('+(KL[a.kind]||a.kind)+') %');head.push(a.title+' grade')});head.push('Average %');
  var rows=[head.map(q).join(',')];
  d.st.forEach(function(s){
    var row=[s.name,s.code],sum=0,n=0;
    d.list.forEach(function(a){
      var b=d.best[s.id+'|'+a.id];
      if(!b){row.push('');row.push('')}
      else if(b.pending){row.push('pending');row.push('')}
      else{sum+=Number(b.percent);n++;row.push(b.percent);row.push(b.grade)}
    });
    row.push(n?Math.round(sum/n*10)/10:'');
    rows.push(row.map(q).join(','));
  });
  var a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+rows.join('\r\n')],{type:'text/csv'}));a.download='gradebook-'+cn()+'.csv';document.body.appendChild(a);a.click();a.remove();
}

function gbSync(){
  var d=T.gb;if(!d){alert('Open the Gradebook first.');return}
  var c=window.C&&window.C(),sbj=window.SB&&window.SB();
  if(!c||!sbj){alert('Select a class and subject in Marks first.');return}
  var roster=c.students||[];
  if(!roster.length){alert('No students found in this class in Marks. Nothing was changed.');return}
  function norm(x){return String(x||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(Boolean).sort().join(' ')}
  function cat(k){k=String(k||'').toLowerCase();
    if(k.indexOf('end')>=0||k==='eu')return'EU';
    if(k.indexOf('form')>=0||k==='fa')return'FA';
    if(k.indexOf('class')>=0||k==='hw')return'HW';
    if(k.indexOf('proj')>=0||k==='gp')return'GP';
    return'QZ'}
  var byName={};roster.forEach(function(r){byName[norm(r.name)]=r});
  var key=S.cls+'|'+S.sub;db.units[key]=db.units[key]||[];
  var done=0,missing={};
  d.list.forEach(function(a){
    var any=d.st.some(function(s){var b=d.best[s.id+'|'+a.id];return b&&!b.pending});
    if(!any)return;
    var u=db.units[key].find(function(x){return x.aid===a.id});
    if(!u){u={id:uid(),cat:cat(a.kind),name:a.title,max:100,aid:a.id};db.units[key].push(u)}
    d.st.forEach(function(s){
      var b=d.best[s.id+'|'+a.id];if(!b||b.pending)return;
      var r=byName[norm(s.name)];
      if(!r){missing[s.name]=1;return}
      db.m[S.cls+'|'+S.sub+'|'+r.id+'|'+u.id]=Math.round(Number(b.percent)*10)/10;done++;
    });
  });
  save();
  var m=Object.keys(missing);
  alert('Synced '+done+' marks to '+sbj.name+'.'+(m.length?'\n\nNot matched by name (not synced):\n'+m.join('\n'):''));
}
/* ---------- PDF UPLOAD ---------- */
function pdfText(f){
  return f.arrayBuffer().then(function(buf){
    pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    return pdfjsLib.getDocument({data:buf}).promise;
  }).then(function(pdf){
    var out='',p=Promise.resolve();
    for(var i=1;i<=pdf.numPages;i++){(function(n){p=p.then(function(){return pdf.getPage(n)}).then(function(pg){return pg.getTextContent()}).then(function(tc){
      var lines=[];
      tc.items.forEach(function(it){
        if(!it.str||!it.str.trim())return;
        var y=it.transform[5],x=it.transform[4],L=null;
        for(var k=0;k<lines.length;k++){if(Math.abs(lines[k].y-y)<3){L=lines[k];break}}
        if(!L){L={y:y,t:[]};lines.push(L)}
        L.t.push({x:x,s:it.str});
      });
      lines.sort(function(a,b){return b.y-a.y});
      lines.forEach(function(l){
        l.t.sort(function(a,b){return a.x-b.x});
        out+=l.t.map(function(z){return z.s}).join(' ').replace(/\s+/g,' ').trim()+'\n';
      });
    })})(i)}
    return p.then(function(){return out});
  });
}
function pdfParseQ(text){
  var blocks=[],cur=null,LET=['A','B','C','D'];
  text.split('\n').forEach(function(l){
    var m=l.match(/^\s*(\d{1,3})\s*[\.\)]\s+(.*)$/);
    if(m&&(!cur||+m[1]===cur.n+1)){cur={n:+m[1],t:m[2]};blocks.push(cur)}
    else if(cur&&l.trim())cur.t+=' '+l.trim();
  });
  return blocks.map(function(b){
    var t=b.t.replace(/\s+/g,' ').trim(),marks='',mm=t.match(/\(\s*(\d+(?:\.\d+)?)\s*marks?\s*\)/i);
    if(mm){marks=mm[1];t=t.replace(mm[0],'').trim()}
    var pos=[],from=0;
    LET.forEach(function(L,idx){
      var re=new RegExp('(?:^|\\s)\\(?'+L+'[\\.\\)]\\s+','g');
      re.lastIndex=from;
      var m=re.exec(t);
      if(m&&pos.length===idx){pos.push({i:m.index,e:re.lastIndex});from=re.lastIndex}
    });
    var o={a:'',b:'',c:'',d:''},stem=t,type;
    if(pos.length>=2){
      stem=t.slice(0,pos[0].i).trim();
      pos.forEach(function(p,j){o['abcd'.charAt(j)]=t.slice(p.e,j+1<pos.length?pos[j+1].i:t.length).trim()});
      type='mcq';
    }
    else if(/true\s*(or|\/|,)\s*false/i.test(t))type='truefalse';
    else if(/_{3,}|\.{5,}|\u2026{2,}/.test(t))type='fill';
    else type='open';
    return {n:b.n,type:type,q:stem,a:o.a,b:o.b,c:o.c,d:o.d,marks:marks,k:''};
  });
}
function pdfParseG(text){
  var a={};
  text.split('\n').forEach(function(l){
    var re=/(\d{1,3})\s*[\.\)\-:]\s*\(?([A-Da-d]|true|false)\)?(?=\s|,|;|$)/gi,ms=[],m;
    while((m=re.exec(l)))ms.push(m);
    if(ms.length>=2){ms.forEach(function(x){a[+x[1]]=x[2]});return}
    var m1=l.match(/^\s*(\d{1,3})\s*[\.\)\-:]\s*(.+)$/);
    if(m1)a[+m1[1]]=m1[2].trim();
  });
  return a;
}
function pdfApply(q,raw){
  if(raw==null)return;
  raw=String(raw).trim();
  if(/^(true|false|ukuri|ikinyoma)$/i.test(raw)&&q.type!=='mcq'){q.type='truefalse';q.k=/^(true|ukuri)$/i.test(raw)?'true':'false';return}
  if(q.type==='mcq'){var m=raw.match(/^\(?([A-Da-d])\b/);q.k=m?m[1].toUpperCase():''}
  else if(q.type==='truefalse'){q.k=/^(t|true|ukuri)/i.test(raw)?'true':(/^(f|false|ikinyoma)/i.test(raw)?'false':'')}
  else if(q.type==='fill')q.k=raw.split(/\s*[;\/]\s*/).join('|');
  else q.k=raw;
}
function pdfView(){
  var units=[];T.qs.forEach(function(q){if(units.indexOf(q.unit)<0)units.push(q.unit)});
  var h='<h3>Upload questions from PDF</h3><p class="mu">The PDF must contain selectable text (made in Word or Google Docs), not a scanned picture. Questions must be numbered 1. 2. 3. and options written A. B. C. D. The marking guide lists answers like: 1. B, 2. True, 3. answer text. Pictures inside the PDF are not imported: add them afterwards with the Add image button in the Questions tab.</p>';
  h+='<div class="row"><input id="pu_u" list="pu_ul" placeholder="Unit (e.g. UNIT 1)"><datalist id="pu_ul">'+units.map(function(u){return'<option value="'+esc(u)+'">'}).join('')+'</datalist><select id="pu_l"><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></div>';
  h+='<p class="mu">Questions PDF:<br><input type="file" id="pu_q" accept=".pdf"></p><p class="mu">Marking guide PDF (answers):<br><input type="file" id="pu_g" accept=".pdf"></p>';
  h+='<p><button class="pri" onclick="BYAT.pdfRead()">Read PDFs</button> <span id="pu_s" class="mu"></span></p><div id="pu_p"></div>';
  box(h);
}
function pdfRead(){
  var s=g('pu_s'),fq=g('pu_q').files[0],fg=g('pu_g').files[0];
  if(!val('pu_u')){s.textContent='Enter the unit first.';return}
  if(!fq){s.textContent='Choose the questions PDF.';return}
  if(!window.pdfjsLib){s.textContent='PDF reader not loaded. Check your internet connection.';return}
  T.pdfU=val('pu_u');T.pdfL=val('pu_l');
  s.textContent='Reading...';
  Promise.all([pdfText(fq),fg?pdfText(fg):Promise.resolve('')]).then(function(r){
    var qs=pdfParseQ(r[0]);
    if(!qs.length){s.textContent='No numbered questions found. The PDF may be a scan (picture) or not numbered 1. 2. 3.';return}
    var ans=pdfParseG(r[1]);
    qs.forEach(function(q){pdfApply(q,ans[q.n])});
    T.pdfq=qs;pdfRender(Object.keys(ans).length);
  }).catch(function(e){s.textContent='Error: '+(e&&e.message||e)});
}
function pdfRender(ng){
  var qs=T.pdfq,miss=qs.filter(function(q){return !q.k}).length;
  var h='<p><b>'+qs.length+' questions found.</b> '+(ng?ng+' answers read from the marking guide. ':'No marking guide answers read. ')+(miss?'<span style="color:#b00">'+miss+' without a correct answer (red border): fill them in.</span>':'All have answers.')+' Check each one, then save.</p>';
  qs.forEach(function(q,i){
    h+='<div style="border-top:1px solid #ddd;padding:8px 0"><label><input type="checkbox" id="pq_in'+i+'" checked> <b>Q'+q.n+'</b></label> <select id="pq_t'+i+'">'+['mcq','truefalse','fill','open'].map(function(t){return'<option'+(t===q.type?' selected':'')+'>'+t+'</option>'}).join('')+'</select>';
    h+='<textarea id="pq_q'+i+'" rows="2" style="width:100%">'+esc(q.q)+'</textarea>';
    h+='<div class="row">'+['a','b','c','d'].map(function(k){return'<input id="pq_'+k+i+'" placeholder="'+k.toUpperCase()+'" value="'+esc(q[k])+'">'}).join('')+'</div>';
    h+='<div class="row"><input id="pq_k'+i+'" placeholder="Correct answer" value="'+esc(q.k)+'"'+(q.k?'':' style="border:1px solid #b00"')+'><label class="mu">Marks <input id="pq_m'+i+'" type="number" style="width:70px" value="'+esc(q.marks)+'" placeholder="auto"></label></div></div>';
  });
  h+='<p><button class="pri" onclick="BYAT.pdfSave()">Save '+qs.length+' questions</button> <span id="pq_s" class="mu"></span></p>';
  g('pu_p').innerHTML=h;g('pu_s').textContent='';
}
function pdfSave(){
  var s=g('pq_s'),rows=[],errs=[];
  T.pdfq.forEach(function(q,i){
    if(!g('pq_in'+i).checked)return;
    var b=buildQ({unit:T.pdfU,level:T.pdfL,type:g('pq_t'+i).value,question:g('pq_q'+i).value.trim(),a:g('pq_a'+i).value.trim(),b:g('pq_b'+i).value.trim(),c:g('pq_c'+i).value.trim(),d:g('pq_d'+i).value.trim(),correct:g('pq_k'+i).value.trim(),marks:g('pq_m'+i).value},i+1);
    if(b.errors.length)errs.push('Q'+q.n+': '+b.errors.join(', '));else rows.push(b.row);
  });
  if(errs.length){s.textContent=errs.join(' | ');return}
  if(!rows.length){s.textContent='Nothing selected.';return}
  s.textContent='Saving...';
  var chunks=[];while(rows.length)chunks.push(rows.splice(0,100));
  (function next(i){
    if(i>=chunks.length){T.pdfq=[];T.view='q';load();return}
    sb().from('assessment_questions').insert(chunks[i]).then(function(r){
      if(r.error){s.textContent='Error: '+r.error.message+' (some questions may already be saved)';return}
      next(i+1);
    });
  })(0);
}
window.BYAT={html:html,load:load,v:v,lvl:lvl,qt:qt,saveQ:saveQ,delQ:delQ,tpl:tpl,csv:csv,doImport:doImport,pub:pub,share:share,delA:delA,refPick:refPick,clrKeep:clrKeep,allU:allU,saveA:saveA,res:res,grade:grade,saveG:saveG,gbCsv:gbCsv,gbSync:gbSync,pdfView:pdfView,pdfRead:pdfRead,pdfSave:pdfSave,pickImg:pickImg,clrImg:clrImg,setImg:setImg,rmImg:rmImg};
})();
