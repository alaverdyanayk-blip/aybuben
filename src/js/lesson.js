/* Урок: ход урока, виды упражнений, проверка, итоги, конфетти. */
let LS=null;
function track(ev,p){try{if(window.__stats)window.__stats(ev,p)}catch(e){}}
const lref=l=>`${LESSONS.indexOf(l)}|${l.id}|${l.t}`;
function startPractice(){let items=[];
  for(const k of dueKeys()){if(items.length>=10)break;const ex=reviewEx(k);if(ex)items.push(ex)}
  if(items.length<10){const pool=LESSONS.filter(l=>S.done[l.id]);const src=pool.length?pool:[LESSONS[0]];let more=[];
    shuffle(src).slice(0,4).forEach(l=>more.push(...l.gen().filter(x=>x.type!=='teach'&&x.type!=='letter'&&x.type!=='trace')));items.push(...sample(more,10-items.length))}
  startLesson({id:'practice',t:'Тренировка',gen:()=>shuffle(items)},true)}
/* Незаконченный урок (план удержания 14.12): после каждого задания урок сохраняется на устройстве.
   Вышел или закрыл Телеграм, и в следующий раз урок продолжится с того же места. Хранится 3 дня, только обычные уроки пути. */
const LSKEY='aybuben-ls',LS_TTL=3*864e5;
function lsSave(){if(!LS||LS.practice||!LESSONS.includes(LS.lesson))return;
  try{localStorage.setItem(LSKEY,JSON.stringify({id:LS.lesson.id,at:Date.now(),queue:LS.cur&&LS.state==='answer'?[LS.cur,...LS.queue]:LS.queue,all:LS.all,total:LS.total,done:LS.done,mistakes:LS.mistakes,wrong:[...LS.wrong],best:LS.best,el:Date.now()-LS.start,k:LS.lastL||''}))}catch(e){}}
function lsGet(id){try{const s=JSON.parse(localStorage.getItem(LSKEY)||'null');
  if(!s||Date.now()-s.at>LS_TTL||!s.queue||!s.queue.length||S.done[s.id]||!LESSONS.some(l=>l.id===s.id))return null;return id&&s.id!==id?null:s}catch(e){return null}}
/* Телеграм свернули или закрыли посреди урока: сохранить и сразу сообщить серверу, чтобы Циро мог позвать обратно */
document.addEventListener('visibilitychange',()=>{if(document.hidden&&LS&&LS.state!=='end'&&LESSONS.includes(LS.lesson)){lsSave();syncU(true)}});
function lsClear(){try{localStorage.removeItem(LSKEY)}catch(e){}}
const lsLeft=s=>Math.max(1,s.total-s.done);
/* Первые уроки без сердечек (17.12, статистика: в первом уроке у новичков кончались сердца и урок закрывался).
   Ошибки там просто возвращаются в конец урока. */
const FREE_N=5;function freeL(l){const i=LESSONS.indexOf(l);return i>=0&&i<FREE_N}
function noHearts(){return LS.practice||freeL(LS.lesson)}
function startLesson(lesson,practice){
  if($('#lesson'))return;   // уже открыт (двойное нажатие на «Начать»)
  const sv=!practice&&LESSONS.includes(lesson)?lsGet(lesson.id):null;
  if(sv)return openLesson(lesson,false,sv.queue,{all:sv.all,total:sv.total,done:sv.done,mistakes:sv.mistakes,wrong:new Set(sv.wrong||[]),best:sv.best||0,start:Date.now()-(sv.el||0),lastL:sv.k||''});
  const items=lesson.gen();
  if(!practice&&LESSONS.includes(lesson)&&lesson.id!=='ab1a'){const rv=dueKeys().filter(k=>!items.some(x=>x.item===k)).slice(0,1).map(reviewEx).filter(Boolean).map(x=>({...x,review:true}));
    if(rv.length)items.splice(Math.max(1,items.length-1),0,...rv)}
  openLesson(lesson,practice,items,{})}
function openLesson(lesson,practice,items,from){
  LS=Object.assign({lesson,practice,all:items.slice(),wrong:new Set(),queue:items.slice(),total:items.filter(x=>x.type!=='teach'&&x.type!=='letter'&&x.type!=='trace').length,done:0,mistakes:0,combo:0,best:0,start:Date.now(),cur:null,state:'answer'},from,{queue:items.slice()});
  const el=document.createElement('div');el.className='lesson';el.id='lesson';
  el.innerHTML=`<div class="l-top"><button class="x" id="lquit" aria-label="Выйти из урока">✕</button><div class="prog"><i id="lprog" style="width:0"></i></div><span class="lcount" id="lcount"></span><span class="pill heart" id="lhearts"></span></div><div class="l-body"><div class="ex" id="ex"></div></div><div class="l-foot" id="lfoot"></div>`;
  $('#layer').appendChild(el);document.body.classList.add('locked');
  $('#lquit').onclick=quitLesson;
  next();
}
function quitLesson(){
  if(LS&&LS.done>0&&LS.state!=='end'){const s=sheet(`<div class="row">${mascot('miss')}<h3 style="flex:1">${LESSONS.includes(LS.lesson)?`Выйти из урока? Осталось ${Math.max(1,LS.total-LS.done)} ${plural(Math.max(1,LS.total-LS.done),'задание','задания','заданий')}. В следующий раз продолжим с этого же места.`:'Выйти? Прогресс этой тренировки не сохранится.'}</h3></div><div class="row"><button class="btn bad" id="qy">Выйти</button><button class="btn plain" data-close>Остаться</button></div>`);s.el.querySelector('#qy').onclick=()=>{s.close();closeLesson()};return}
  closeLesson()}
function stopTrace(){if(LS&&LS.tr){LS.tr.destroy();LS.tr=null}}
function closeLesson(){stopTrace();const el=$('#lesson');el&&el.remove();if(!$('#layer').children.length)document.body.classList.remove('locked');LS=null;route();syncU(true)}
function hudLesson(){$('#lprog').style.width=(LS.total?LS.done/LS.total*100:0)+'%';$('#lcount').textContent=LS.total?(LS.done>=LS.total?(LS.queue.length?'последнее':''):`осталось ${LS.total-LS.done}`):'';const hb=$('#lhearts');hb.hidden=!LS.practice&&freeL(LS.lesson);hb.innerHTML=LS.practice?`${IC.heart}∞`:`${IC.heart}${S.hearts}`}
function next(){
  hudLesson();
  if(!LS.queue.length){if(LESSONS.includes(LS.lesson))lsClear();return LS.lesson.fin?LS.lesson.fin():LS.lesson.place?finishPlacement():LS.lesson.story?finishStory():finishLesson()}
  if(!noHearts()&&S.hearts<=0)return failLesson();
  stopTrace();const ex=LS.queue.shift();LS.cur=ex;LS.state='answer';LS.sel=null;if(ex.type==='letter'&&ex.l)LS.lastL=ex.l.U;lsSave();
  if(ex.seen)ex.seen();
  const box=$('#ex');box.innerHTML='';$('#lfoot').className='l-foot';
  box.innerHTML=`<div class="combo">${LS.combo>=3?`<span class="chipf">${IC.flame}${LS.combo} подряд</span>`:''}</div>`;
  if(ex.type==='teach')renderTeach(ex,box);
  else if(ex.type==='letter')renderLetterCard(ex.l,box,ex);
  else if(ex.type==='trace')renderTrace(ex,box);
  else if(ex.type==='choice')renderChoice(ex,box);
  else if(ex.type==='build')renderBuild(ex,box);
  else if(ex.type==='match')renderMatch(ex,box);
  if(ex.review){const h=box.querySelector('.qhead')||box.querySelector('h2');h&&h.insertAdjacentHTML('beforebegin','<span class="rv-tag">Повторение</span>')}
  $('.l-body').scrollTop=0;
}
function foot(html){$('#lfoot').innerHTML=`<div class="foot-in">${html}</div>`}
/* Кнопка появляется там же, где только что нажимали («Проверить» → «Дальше»): второе касание двойного нажатия
   не должно проскакивать объяснение или карточку новой буквы. Срабатывает только спустя треть секунды после показа. */
function tapNext(b,fn){const t0=performance.now();b.onclick=e=>{if(e&&e.isTrusted&&e.detail>0&&performance.now()-t0<320)return;fn()}}
function footCheck(enabled){foot(`<span></span><button class="btn" id="chk" ${enabled?'':'disabled'}>Проверить</button>`);$('#chk').onclick=check}
function footNext(label='Дальше'){foot(`<span></span><button class="btn" id="nxt">${label}</button>`);tapNext($('#nxt'),()=>next());$('#nxt').focus();LS.state='info'}
/* Пропись в уроке: ошибки не отнимают сердца, можно пропустить */
function renderTrace(ex,box){box.insertAdjacentHTML('beforeend',`<h2>Напишите букву <span class="arm">${esc(ex.key)}</span></h2><p class="tr-hint">Обведите пальцем по порядку. Зелёная точка — где начать штрих.</p><div id="tr-box"></div>`);
  foot(`<button class="link" id="tr-skip">Пропустить</button><button class="btn" id="nxt" disabled>Дальше</button>`);LS.state='info';
  $('#nxt').onclick=()=>next();$('#tr-skip').onclick=()=>next();
  LS.tr=tracer($('#tr-box'),ex.key,{onDone:m=>{$('#nxt').disabled=false;$('#tr-skip').hidden=true;if(!m)sGood();$('#nxt').focus()}})}
function renderTeach(ex,box){box.insertAdjacentHTML('beforeend',`<h2>${esc(ex.title)}</h2><div class="ciro-say stack">${mascot('happy','m-idle',ex.outfit)}<div class="bubble teach">${ex.html}</div></div>`);footNext('Понятно');if(ex.say)autoSay(ex.say,250)}
function exWord(l,ex){const a=ex?ex.a:l.w,m=ex?ex.m:l.m,w=ex||WORDS.find(x=>x.a===l.w);
  return `<div class="ex-word"><span class="lbl">Пример</span><div class="ew-top"><span class="w">${hl(a,l.k)}</span>${spk2(a)}</div><div class="ew-mean"><b>${esc(m)}</b>${w?`<span>звучит «${esc(w.r)}»</span>`:''}</div>${bd(a,l.k)}</div>`}
/* Экран новой буквы «Циро знакомит» (макет Дизайнера 13.12, вариант А): Циро с пузырём, буква на каменной плитке,
   «читается как …», кнопка звука; звук буквы играет сам. Подсказка целиком показывается после следующего вопроса. */
const sndText=l=>l.s.split(' / ').map(x=>`«${esc(x)}»`).join(' или ');
function shortTip(l){if(l===LETTERS[0])return 'С неё начинается алфавит.';if(!l.tip)return '';const f=l.tip.split(/(?<=\.)\s/)[0];return f.length<=70?f:''}
function letterLine(l,ex){
  if(l===LETTERS[0])return `Название буквы «${esc(l.nm)}». От «айб» и «бен» и пошло слово «Айбубен».`;
  const nm=`Название «${esc(l.nm)}»`,w=ex.ex;
  if(w)return `${nm}. Пример: <span class="arm">${hl(w.a,l.k)}</span> (${esc(w.m)})${spk(w.a,'sm')}`;
  if(ex.syl&&ex.syl.length)return `${nm}. Слоги: <span class="arm">${ex.syl.slice(0,3).join(', ')}</span>`;
  return nm+'.'}
function renderLetterCard(l,box,ex={}){const first=l===LETTERS[0],tip=shortTip(l),snd=letterSnd(l);
  box.insertAdjacentHTML('beforeend',`<div class="nl"><div class="nl-top">${mascot('wow','m-idle')}<div class="nl-say"><h2>${first?'Знакомьтесь, первая буква!':'Новая буква!'}</h2>${tip?`<p>${esc(tip)}</p>`:''}</div></div>
   <div class="nl-tile"><div class="nl-gl">${l.U}${l.U!==l.k?`<small> ${l.k}</small>`:''}</div><div class="nl-snd">читается как ${sndText(l)}</div>${hasAudio(snd)?`<button class="nl-play" data-say="${esc(snd)}">${SPK_SVG}Послушать ещё раз</button>`:''}</div>
   <p class="nl-line">${letterLine(l,ex)}</p></div>`);
  footNext(first?'Понятно!':'Дальше');autoSay(snd,250)}
/* Вопрос задания — в пузыре у Циро (разбор Дизайнера 29.11) */
function qhead(t,mood='think'){return `<div class="qhead">${mascot(mood,'m-idle')}<h2>${esc(t)}</h2></div>`}
function renderChoice(ex,box){
  const opts=shuffle(ex.options);LS.opts=opts;
  const pre=preSay(ex);
  let bigHtml=ex.bigCls==='sent'?esc(ex.big).replace('___','<span class="gap">?</span>'):esc(ex.big);
  if(ex.listen)bigHtml=`<div class="listen-row">${spk(ex.listen,'huge')}${spkSlow(ex.listen)}</div>`;else if(pre)bigHtml+=spk(pre);
  const d=ex.dlg,bigBox=d?`<div class="dlg">${mascot('happy','m-idle',ex.outfit)}<div class="bubble"><span class="who">${esc(ex.who)}</span><span class="dq">${esc(d.q[0])}${spk(d.q[0],'sm')}</span><span class="dr">«${esc(d.q[1])}»</span><span class="dm">${esc(d.q[2])}</span></div></div>`:`<div class="big ${ex.listen?'':ex.bigCls||'word'}">${bigHtml}</div>`;
  box.insertAdjacentHTML('beforeend',`${d?`<h2>${esc(ex.prompt)}</h2>`:qhead(ex.prompt,ex.listen?'listen':'think')}${bigBox}${ex.sub?`<div class="sub">${esc(ex.sub)}</div>`:''}
   <div class="opts ${ex.optR?'one':''}">${opts.map((o,i)=>`<button class="opt ${ex.optArm?'arm':''}" data-i="${i}" aria-pressed="false"><span class="k">${i+1}</span>${esc(o)}${ex.optR&&PHMAP.has(o)?`<small class="or">${esc(PHMAP.get(o)[1])}</small>`:''}</button>`).join('')}</div>`);
  box.querySelectorAll('.opt').forEach(b=>b.onclick=()=>selectOpt(+b.dataset.i));
  footCheck(false);if(ex.listen)autoSay(ex.listen);else if(pre)autoSay(pre);else if(d&&hasAudio(d.q[0]))autoSay(d.q[0]);
}
const ARMRE=/[\u0531-\u0587]/;
function preSay(ex){if(ex.listen)return null;if(!ARMRE.test(ex.big)||ex.big.includes('___'))return null;
  if(/^Как это читается|^Как читается это слово|^Как читается эта буква|^Как сказать на литературном|^Добавьте артикль|^Сделайте множественное|^Где ударение|^Какой знак|^Что значит знак/.test(ex.prompt))return null;
  return hasAudio(ex.big)?ex.big:null}
function postSay(ex){if(ex.listen)return ex.listen;if(/^Как читается это слово/.test(ex.prompt)&&hasAudio(ex.big))return ex.big;if(ex.type==='build')return ex.show;
  if(ex.optArm&&hasAudio(ex.correct))return ex.correct;
  if(ex.big&&ex.big.includes('___')){const f=ex.big.replace('___',ex.correct);if(hasAudio(f))return f}
  if(ex.big&&hasAudio(ex.big))return ex.big;return null}
function selectOpt(i){if(LS.state!=='answer')return;LS.sel=i;document.querySelectorAll('#ex .opt').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));$('#chk').disabled=false}
function renderBuild(ex,box){
  const tiles=shuffle(ex.tiles.map((t,i)=>({t,i})));LS.built=[];
  box.insertAdjacentHTML('beforeend',`${qhead(ex.prompt,ex.listen?'listen':'think')}<div class="big ru" style="min-height:80px">${ex.listen?`<div class="listen-row">${spk(ex.listen,'huge')}${spkSlow(ex.listen)}</div>`:esc(ex.sub)}</div><div class="answer-line ${ex.letters?'letters':''}" id="aline"></div><div class="bank" id="bank">${tiles.map(o=>`<button class="tile ${ex.letters?'l':''}" data-i="${o.i}">${esc(o.t)}</button>`).join('')}</div>`);
  const draw=()=>{const a=$('#aline');a.innerHTML=LS.built.map(i=>`<button class="tile ${ex.letters?'l':''}" data-i="${i}">${esc(ex.tiles[i])}</button>`).join('');
    a.querySelectorAll('.tile').forEach(b=>b.onclick=()=>{if(LS.state!=='answer')return;const i=+b.dataset.i;LS.built=LS.built.filter(x=>x!==i);draw()});
    document.querySelectorAll('#bank .tile').forEach(b=>b.classList.toggle('ghost',LS.built.includes(+b.dataset.i)));
    const c=$('#chk');if(c)c.disabled=!LS.built.length};
  box.querySelectorAll('#bank .tile').forEach(b=>b.onclick=()=>{if(LS.state!=='answer')return;const i=+b.dataset.i;if(!LS.built.includes(i)){LS.built.push(i);draw()}});
  footCheck(false);draw();if(ex.listen)autoSay(ex.listen);
}
function renderMatch(ex,box){
  const left=shuffle(ex.pairs.map((p,i)=>({t:p[0],i}))),right=shuffle(ex.pairs.map((p,i)=>({t:p[1],i})));
  const armL=/[Ա-֏]/.test(ex.pairs[0][0]),armR=/[Ա-֏]/.test(ex.pairs[0][1]);
  const lt=ex.pairs.every(p=>[...p[0]].length<=2&&[...p[1]].length<=2);
  box.insertAdjacentHTML('beforeend',`${qhead(lt?'Заглавная и строчная':'Найдите пары')}<div class="match${lt?' lt':''}"><div class="col">${left.map((o,k)=>`<button class="mi ${armL?'arm':''} ${o.t.length>11?'long':''}" style="grid-column:1;grid-row:${k+1}" data-s="L" data-i="${o.i}" aria-pressed="false">${esc(o.t)}</button>`).join('')}</div><div class="col">${right.map((o,k)=>`<button class="mi ${armR?'arm':''} ${o.t.length>11?'long':''}" style="grid-column:2;grid-row:${k+1}" data-s="R" data-i="${o.i}" aria-pressed="false">${esc(o.t)}</button>`).join('')}</div></div>`);
  let selL=null,selR=null,matched=0,errs=0;
  box.querySelectorAll('.mi').forEach(b=>b.onclick=()=>{
    if(!lt&&ARMRE.test(b.textContent)&&S.voice!==false)say(b.textContent.trim());
    if(b.dataset.s==='L'){selL=b;box.querySelectorAll('.mi[data-s="L"]').forEach(x=>x.setAttribute('aria-pressed',x===b))}else{selR=b;box.querySelectorAll('.mi[data-s="R"]').forEach(x=>x.setAttribute('aria-pressed',x===b))}
    if(selL&&selR){const ok=selL.dataset.i===selR.dataset.i,a=selL,c=selR;selL=selR=null;
      [a,c].forEach(x=>x.setAttribute('aria-pressed','false'));
      if(ok){a.classList.add('ok');c.classList.add('ok');matched++;const lk=lt&&BY[units(c.textContent.trim())[0]];
        if(lk&&S.voice!==false&&say(letterSnd(lk))){}else if(lt||!(S.voice!==false&&(ARMRE.test(a.textContent)||ARMRE.test(c.textContent))))tone([[700+matched*60,.1]]);
        if(matched===ex.pairs.length){LS.state='checked';LS.done++;LS.combo++;LS.best=Math.max(LS.best,LS.combo);feedback(true,errs?`Ошибок в парах: ${errs}`:'Все пары найдены')}}
      else{errs++;a.classList.add('no');c.classList.add('no');sBad();setTimeout(()=>{a.classList.remove('no');c.classList.remove('no')},450)}}
  });
  foot(`<span style="color:var(--muted)">${lt?'Нажмите букву слева, потом её пару справа':'Нажмите слово слева, потом его пару справа'}</span><span></span>`);
}
function check(){
  const ex=LS.cur;if(LS.state!=='answer')return;let ok=false;
  if(ex.type==='choice'){if(LS.sel==null)return;const val=LS.opts[LS.sel];ok=val===ex.correct;
    document.querySelectorAll('#ex .opt').forEach((b,j)=>{b.disabled=true;if(LS.opts[j]===ex.correct)b.classList.add('good');else if(j===LS.sel)b.classList.add('bad')})}
  else if(ex.type==='build'){if(!LS.built.length)return;const got=LS.built.map(i=>ex.tiles[i]).join('|');ok=ex.answers.some(a=>a.join('|')===got)}
  LS.state='checked';
  if(ok&&ex.right)ex.right();
  if(ex.item)memUpdate(ex.item,ok);
  if(ok&&ex.listen)dqAdd('h');if(!ok&&ex.item)LS.wrong.add(ex.item);
  if(LS.lesson.place){placeAnswer(ex,ok);ok?LS.combo++:(LS.combo=0)}
  else if(ok){LS.done++;LS.combo++;LS.best=Math.max(LS.best,LS.combo);if(ex.tag==='read')S.read++}
  else{LS.mistakes++;LS.combo=0;if(!noHearts()){S.hearts=Math.max(0,hearts()-1);if(S.hearts===MAXH-1)S.heartsTs=Date.now()}save();LS.queue.push(ex)}
  let detail='';
  if(!ok){const ans=ex.type==='choice'?ex.correct:ex.show;detail=`Правильно: <span class="a">${esc(ans)}</span>`}
  if(ex.explain)detail+=(detail?'<br>':'')+ex.explain;
  if(!ok&&ex.type==='choice')detail+=wrongTip(ex,LS.opts[LS.sel]);
  if(ok&&ex.type==='build'&&ex.answers.length>1)detail=(detail?detail+'<br>':'')+'Можно и так: <span class="a">'+esc(ex.answers.map(a=>a.join(' ')).filter(a=>a!==LS.built.map(i=>ex.tiles[i]).join(' '))[0]||'')+'</span>';
  if(ex.after)detail+=ex.after;
  const ps=postSay(ex);if(ps){detail=`<span style="display:inline-flex;gap:8px;align-items:center;vertical-align:middle">${spk(ps,'sm')}</span> `+detail;autoSay(ps,420)}
  feedback(ok,detail);
}
function feedback(ok,detail){
  ok?sGood():sBad();hudLesson();
  $('#lfoot').className='l-foot '+(ok?'good':'bad');
  const p=pick(PRAISE),hot=ok&&LS.combo>=3;
  const title=ok?`<span class="arm">${p[0]}</span><span class="tr">${hot?`${LS.combo} подряд — ты в ударе!`:p[1]}</span>`:'Не совсем';
  foot(`<div class="fb">${mascot(ok?(hot?'cheer':'happy'):'encourage',ok?'m-jump':'m-shake')}<div style="min-width:0"><div class="t">${title}</div>${ok?'':`<div class="ciro-line">${pick(OOPS)}</div>`}<div class="d">${detail||''}</div></div></div><button class="btn ${ok?'good':'bad'}" id="nxt">Дальше</button>`);
  tapNext($('#nxt'),()=>next());$('#nxt').focus();
}
/* Конец урока тремя короткими экранами (макет Дизайнера 13.12):
   1) праздник (всегда), 2) огонёк серии (первый урок за день или когда пора спросить про напоминания), 3) цель дня (только после самого первого урока).
   Все экраны кладутся сразу, видимый один; кнопка внизу листает их, на последнем закрывает урок. */
function finishLesson(){
  LS.state='end';const prac=LS.practice,perfect=LS.mistakes===0;dqAdd('l');
  const xp=prac?5:10+(perfect?5:0);
  const PL=LS.lesson.ph;let phFirst=false;
  if(prac)track('practice');else if(PL)track('phrase',PL.id+'-'+PL.n);else{track('lesson',lref(LS.lesson));if(!S.done[LS.lesson.id])track('lesson_first',lref(LS.lesson))}
  const firstEver=!prac&&!PL&&!LS.lesson.place&&!Object.keys(S.done).length;   // первый урок: здесь спрашиваем цель дня
  if(prac){S.hearts=Math.min(MAXH,hearts()+1)}else if(PL){const r=S.phr[PL.id]=S.phr[PL.id]||{},k='l'+PL.n;phFirst=!r[k];r[k]=(r[k]||0)+1;if(perfect)S.perfect++}else{S.done[LS.lesson.id]=(S.done[LS.lesson.id]||0)+1;if(perfect)S.perfect++}
  const dayFirst=S.lastDay!==today();
  const goalBefore=todayXP()>=S.goal,lvBefore=level();addXP(xp);const goalNow=!goalBefore&&todayXP()>=S.goal;
  const newA=checkAch();save();
  const U=!prac&&!PL&&UNITS[LS.lesson.unit],unitDone=!!(U&&S.done[LS.lesson.id]===1&&LESSONS.filter(l=>l.unit===LS.lesson.unit).every(l=>S.done[l.id]));
  const secs=Math.round((Date.now()-LS.start)/1000),acc=Math.round(LS.total/(LS.total+LS.mistakes)*100);
  $('#lprog').style.width='100%';
  const line=pick(prac?ENDLINE.prac:perfect?ENDLINE.perfect:LS.mistakes<=2?ENDLINE.good:ENDLINE.hard);
  if(!prac){S.hrs=S.hrs||{};const hh=new Date().getHours();S.hrs[hh]=(S.hrs[hh]||0)+1}
  const ask=!prac?askNotif():'';
  const fire=dayFirst||!!ask;
  const mile=streakMile()+(FRZ.got?`<div class="unlock mile frz"><b>${IC.frost} Новая заморозка серии!</b><p style="margin:0">Если пропустишь день, огонёк не погаснет. Сейчас заморозок: ${frzLeft()} из ${FRZ_MAX}.</p></div>`:'');FRZ.got=0;if(!prac&&S.refBy&&!S.refClaimed)refClaim();save();syncU();
  const lets=[...new Set(LS.all.filter(x=>x.type==='letter').map(x=>x.l))],nKnow=learnedSet().size;
  const title=firstEver?'Первый урок пройден!':prac?'Тренировка окончена':perfect?'Урок без ошибок!':'Урок пройден!';
  const sub=lets.length&&!prac?`Вы уже читаете ${nKnow} ${plural(nKnow,'армянскую букву','армянские буквы','армянских букв')}`:'';
  const tm=secs<60?`${secs} сек`:`${Math.round(secs/60)} мин`;
  const st=streakNow();
  const s1=`<section class="end end1" data-stage="1"><div class="glow"><span id="end-ciro">${mascot(newA.length||unitDone?'proud':'clap','m-jump')}</span></div><h2>${title}</h2>
   ${sub?`<p class="end-sub">${sub}</p>`:`<div class="bubble">${line}</div>`}
   ${lets.length?`<div class="end-lets">${lets.map(l=>`<span>${l.U}</span>`).join('')}</div>`:''}
   <div class="end-chips"><span class="ec xp">+${xp} XP</span><span class="ec ok">${perfect?'без ошибок':`точность ${acc}%`}</span><span class="ec tm">${tm}</span></div>
   ${goalNow&&!fire?`<p class="end-sub">Цель дня выполнена!</p>`:''}
   ${fire?'':mile}${levelUps(lvBefore)}${PL&&PL.n===2&&phFirst?costumeUnlock(PL.id):''}
   ${learnedHtml(prac,true)}
   ${newA.length?`<div><p style="margin:0 0 8px;font-weight:700">Новое достижение</p><div class="achv-new">${newA.map(a=>`<button class="chip ach-sh" data-ach="${a.id}">${IC[a.ic]} ${esc(a.t)} <u>Поделиться</u></button>`).join('')}</div></div>`:''}${!prac&&!PL&&!firstEver?inviteNudge():''}</section>`;
  const wk=weekRow();
  const s2=fire?`<section class="end end2" data-stage="2" hidden><div class="fire"><svg viewBox="0 0 40 48" aria-hidden="true"><path d="M20 2c3 9 14 14 14 28a14 14 0 01-28 0c0-7 4-11 7-14 0 5 2 8 5 9-2-9 0-16 2-23z" fill="var(--apri)"/><path d="M20 22c2 5 7 8 7 15a7 7 0 01-14 0c0-4 3-6 4-8 1 3 2 4 3 4-1-4-1-8 0-11z" fill="#FFD27A"/></svg><b>${st}</b></div><h2>${plural(st,'день','дня','дней')} подряд!</h2>
   <p class="end-sub">${st<=1?'Огонёк зажёгся. Загляните завтра, и он станет больше.':goalNow?'Цель дня выполнена! Загляните завтра, чтобы огонёк не погас.':'Загляните завтра, чтобы огонёк не погас.'}</p>
   ${wk}${mile}${ask}${!prac&&!PL&&firstEver&&!ask?inviteNudge():''}</section>`:'';
  const s3=firstEver?`<section class="end end3" data-stage="3" hidden><div class="nl-top">${mascot('think','m-idle')}<div class="nl-say"><h2>Сколько уроков в день будем проходить?</h2></div></div>
   <div class="eg-cards" role="group" aria-label="Цель дня">${[[10,'1 урок','спокойно, около 5 минут'],[20,'2 урока','обычно, около 10 минут'],[30,'3 урока','всерьёз, около 15 минут']].map(([v,t,d])=>`<button data-eg="${v}" aria-pressed="${S.goal===v}"><span><b>${t}</b><small>${d}</small></span><i aria-hidden="true"><svg viewBox="0 0 26 26" width="26" height="26"><circle cx="13" cy="13" r="12" fill="var(--apri)"/><path d="M7.5 13.5l3.5 3.5 7.5-8" stroke="var(--apri-ink)" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></i></button>`).join('')}</div>
   <p class="end-note">Можно поменять в профиле в любой момент</p></section>`:'';
  $('#ex').innerHTML=s1+s2+s3;
  const stages=[...document.querySelectorAll('#ex [data-stage]')];let cur=0;
  const nx=!prac&&!PL&&!LS.lesson.place?nextLessonCard():null;if(nx)stages[stages.length-1].insertAdjacentHTML('beforeend',nx.html);
  const btn=()=>{const last=cur===stages.length-1,asking=stages[cur].querySelector('#ask-nt [data-nt]');
    $('#lfoot').className='l-foot';
    if(asking){foot('');$('#lfoot').classList.add('hide')}
    else if(last&&nx){foot(`<button class="btn plain" id="later">Позже</button><button class="btn" id="nxt">Ещё урок</button>`);$('#later').onclick=closeLesson;tapNext($('#nxt'),()=>{closeLesson();startLesson(nx.l,false)});$('#nxt').focus()}
    else{foot(`<span></span><button class="btn" id="nxt">${last?(firstEver?'Готово':'Продолжить'):'Дальше'}</button>`);tapNext($('#nxt'),last?closeLesson:go);$('#nxt').focus()}};
  const go=()=>{stages[cur].hidden=true;cur++;stages[cur].hidden=false;$('.l-body').scrollTop=0;btn()};
  window.onNtDone=()=>{if(LS&&LS.state==='end'&&stages[cur]&&stages[cur].contains($('#ask-nt')))btn()};
  btn();
  document.querySelectorAll('[data-eg]').forEach(b=>b.onclick=()=>{S.goal=+b.dataset.eg;save();document.querySelectorAll('[data-eg]').forEach(x=>x.setAttribute('aria-pressed',x===b))});
  wireWear('#end-ciro');wireGrowth();document.querySelectorAll('.ach-sh').forEach(b=>b.onclick=()=>achShare(b.dataset.ach));sWin();confetti();
}
/* Подсказка после ошибки в буквах (17.12, трудные уроки вроде Թ Ծ Փ): что на самом деле значит выбранный ответ,
   чтобы похожие буквы и звуки (Թ/Տ, Փ/Պ, Ծ/Ց) различались, а не просто запоминался правильный вариант. */
function wrongTip(ex,val){if(!ex.item||ex.item[0]!=='#'||val==null)return '';let t='';
  if(ex.bigCls==='glyph'){const l=LETTERS.find(x=>x.s===val);if(l)t=`«${esc(val)}» — это буква <span class="a">${l.U} ${l.k}</span>`}
  else if(ex.bigCls==='snd'){const l=LETTERS.find(x=>x.U===val||x.k===val);if(l)t=`<span class="a">${esc(val)}</span> — это «${esc(l.s)}»`}
  return t?`<br><span class="wr-tip">А ваш ответ: ${t}</span>`:''}
/* «Ещё урок» в конце урока (17.12: после первого урока уходило 40%). Следующий открытый непройденный урок
   и, если близко урок чтения слов, сколько до него осталось. Нет сердечек и урок не из первых — карточки нет. */
function nextLessonCard(){const i=LESSONS.findIndex((l,i)=>unlocked(i)&&!S.done[l.id]);if(i<0)return null;const l=LESSONS[i];
  if(hearts()<=0&&!freeL(l))return null;
  const k=LESSONS.findIndex((x,j)=>j>=i&&/^ab\d+w$/.test(x.id)),n=k<0?0:k-i+1;
  const hint=n>1&&n<=3?`Ещё ${n} ${plural(n,'урок','урока','уроков')}, и будем читать слова`:'Около 3 минут';
  return {l,html:`<div class="nxl"><span class="nxl-g arm">${esc([...(l.g||'')][0]||'')}</span><div><small>Следующий урок</small><b>${esc(l.t)}</b><span>${hint}</span></div></div>`}}
/* Неделя пн–вс для экрана огонька: дни с занятиями горят, сегодня — абрикосовый кружок */
function weekRow(){const t=new Date(),dw=(t.getDay()+6)%7,fd=new Set(S.frzDays||[]),wd=['пн','вт','ср','чт','пт','сб','вс'];
  return `<div class="wk" role="img" aria-label="Неделя занятий">${wd.map((n,i)=>{const d=new Date(t);d.setDate(t.getDate()-dw+i);const k=dstr(d),on=(S.daily[k]||0)>0,fz=fd.has(k),tt=i===dw;
    return `<span class="${tt?'t':on?'on':fz?'fz':''}"><i>${tt||on?IC.flame:fz?IC.frost:''}</i><small>${n}</small></span>`}).join('')}</div>`}
/* Итог урока: какие буквы и слова встретились (со звуком) и сколько ошибок вернётся в повторение */
function learnedHtml(prac,noLets){const lets=[...new Set(LS.all.filter(x=>x.type==='letter').map(x=>x.l))],seen=new Set(),ws=[];
  LS.all.forEach(x=>{const k=x.item;if(!k||k[0]==='#'||seen.has(k))return;const w=WORDS.find(v=>v.a===k);if(w){seen.add(k);ws.push(w)}});
  const wr=LS.wrong.size,show=ws.slice(0,6);const had=lets.length>0;if(noLets)lets.length=0;if(!lets.length&&!show.length)return '';
  const cnt=[lets.length?`${lets.length} ${plural(lets.length,'буква','буквы','букв')}`:'',show.length?`${show.length} ${plural(show.length,'слово','слова','слов')}`:''].filter(Boolean).join(' · ');
  return `<section class="learned"><div class="ln-h"><b>${prac?'Повторили':had?'Вы научились читать':'Слова урока'}</b><span>${cnt}</span></div>
   ${lets.length?`<div class="ln-l">${lets.map(l=>`<span class="arm">${l.U}</span>`).join('')}</div>`:''}
   ${show.map(w=>`<div class="ln-w"><div><span class="arm">${esc(w.a)}</span><span>«${esc(w.r)}» — ${esc(w.m)}</span></div>${spk(w.a,'sm')}</div>`).join('')}</section>
   ${wr?`<div class="ln-next"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg><span>Где были ошибки (${wr}), повторим в ближайших уроках и тренировке.</span></div>`:''}`}
function failLesson(){LS.state='end';if(LS.lesson.id!=='practice')track('fail',lref(LS.lesson));
  $('#ex').innerHTML=`<div class="end">${mascot('sleep','m-idle')}<h2 style="color:var(--bad)">Сердца закончились</h2><div class="bubble">Сердечко восстанавливается за 30 минут. Или давай потренируемся на пройденном — сразу получишь одно.</div></div>`;
  $('#lfoot').className='l-foot';foot(`<button class="btn plain" id="out">Выйти</button><button class="btn" id="pr">Тренировка</button>`);
  $('#out').onclick=closeLesson;$('#pr').onclick=()=>{stopTrace();const el=$('#lesson');el&&el.remove();LS=null;startPractice()}}
function costumeUnlock(id){const c=COSTUMES.find(x=>x.ph===id);return `<div class="unlock"><b>Новый костюм для Циро!</b><div class="unlock-item">${mascot('cheer','',c.id)}<div>Циро теперь <b>${esc(c.t.toLowerCase())}</b><br><button class="btn plain sm" data-wear="${c.id}">Надеть</button></div></div></div>`}
function levelUps(lvBefore){const lv=level();if(lv<=lvBefore)return '';const items=OUTFITS.filter(o=>o.id&&o.lv>lvBefore&&o.lv<=lv);
  return `<div class="unlock"><b>Новый уровень: ${lv}</b>${items.map(o=>`<div class="unlock-item">${mascot('cheer','',o.id)}<div>Новая вещь для Циро: <b>${o.t}</b><br><button class="btn plain sm" data-wear="${o.id}">Надеть</button></div></div>`).join('')}</div>`}
function wireWear(sel){document.querySelectorAll('[data-wear]').forEach(b=>b.onclick=()=>{S.outfit=b.dataset.wear;save();b.textContent='Надето';b.disabled=true;const host=$(sel);if(host)host.innerHTML=mascot('cheer','m-jump')})}
document.addEventListener('keydown',e=>{
  if(!LS||$('.scrim'))return;
  if(LS.state==='answer'&&LS.cur&&LS.cur.type==='choice'&&/^[1-4]$/.test(e.key)&&+e.key<=LS.opts.length){selectOpt(+e.key-1)}
  else if(e.key==='Enter'){const b=$('#chk')||$('#nxt');if(b&&!b.disabled&&document.activeElement!==b){e.preventDefault();b.click()}}
});
function confetti(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const cv=$('#confetti');cv.hidden=false;const d=devicePixelRatio||1;cv.width=innerWidth*d;cv.height=innerHeight*d;const x=cv.getContext('2d');x.scale(d,d);
  const cs=getComputedStyle(document.documentElement),cols=['--b0','--b1','--b2','--b3','--gold'].map(v=>cs.getPropertyValue(v).trim());
  const P=Array.from({length:110},()=>({x:innerWidth/2+(Math.random()-.5)*120,y:innerHeight*.35,vx:(Math.random()-.5)*12,vy:-Math.random()*12-4,r:Math.random()*6+4,c:pick(cols),a:Math.random()*6,s:(Math.random()-.5)*.3}));
  let t=0;(function f(){x.clearRect(0,0,innerWidth,innerHeight);P.forEach(p=>{p.vy+=.35;p.x+=p.vx;p.y+=p.vy;p.vx*=.99;p.a+=p.s;x.save();x.translate(p.x,p.y);x.rotate(p.a);x.fillStyle=p.c;x.fillRect(-p.r/2,-p.r/4,p.r,p.r/2);x.restore()});if(++t<110)requestAnimationFrame(f);else{cv.hidden=true}})()}
