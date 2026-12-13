/* Главный экран: Циро, путь уроков, окна урока и раздела. */
function ciroStatus(){const st=streakNow(),tx=todayXP(),left=Math.max(0,S.goal-tx),fresh=!S.xp&&!Object.keys(S.done).length;
  if(fresh)return {mood:'happy',t:'Я — Циро, армянский абрикос. Научу тебя читать и писать на литературном армянском. Начнём с первых букв?'};
  if(FRZ.saved&&tx<S.goal)return {mood:'miss',t:`${FRZ.saved>1?`Тебя не было ${FRZ.saved} ${plural(FRZ.saved,'день','дня','дней')}`:'Вчера ты пропустил день'} — заморозка сохранила огонёк. ${frzLeft()?`Осталось заморозок: ${frzLeft()}.`:'Заморозок больше нет, так что сегодня один урок — и огонёк горит дальше.'}`};
  if(tx>=S.goal)return {mood:'cheer',t:st>=3?`Цель дня выполнена! ${st} ${plural(st,'день','дня','дней')} подряд — бабушка уже рассказала соседям. Ещё урок?`:`Цель дня выполнена!${st>1?` Огонёк горит ${st} ${plural(st,'день','дня','дней')}.`:''} Можно отдохнуть… или ещё урок?`};
  if(st>0&&S.lastDay!==today())return {mood:'wow',t:`Огонёк горит ${st} ${plural(st,'день','дня','дней')}. Один урок сегодня — и он не погаснет!`};
  if(S.lastDay&&daysBetween(S.lastDay,today())>=3)return {mood:'miss',t:'Соскучился! Долму пришлось доедать одному. Начнём с повторения?'};
  if(st===0&&(S.best||0)>0)return {mood:'encourage',t:'Огонёк погас, но это не беда. Зажжём новый?'};
  const n=Math.ceil(left/10);return {mood:'happy',t:`До цели дня ${left} XP — примерно ${n} ${plural(n,'урок','урока','уроков')}.`}}
/* Подпись шага для главной карточки: «Шаг 2 · Скажи «привет»» или раздел */
function stepOf(l){const u=UNITS[l.unit],m=/^ab(\d)/.exec(l.id);return u.alpha&&m?`Шаг ${m[1]} · ${GROUPS[m[1]-1]}`:`${u.k} · ${u.t}`}
function renderLearn(){
  const curIdx=LESSONS.findIndex((l,i)=>unlocked(i)&&!S.done[l.id]);
  const g=ciroGreet(),stt=ciroStatus(),tx=todayXP(),pct=Math.min(100,Math.round(tx/S.goal*100));
  const kn=new Set(LETTERS.filter(letterLearned).map(l=>l.k)),wr=WORDS.filter(w=>hasAudio(w.a)&&readable(w,kn)),wpool=wr.length>=5?wr:WORDS.filter(w=>hasAudio(w.a)),wod=wpool.length?wpool[Math.floor(Date.now()/864e5)%wpool.length]:null;
  if(S.factI==null)S.factI=Math.floor(Math.random()*FACTS.length);
  const ctaLabel=curIdx<0?'Тренировка':(!S.xp?'Начать первый урок':`Продолжить · ${LESSONS[curIdx].t}`);
  const due=dueKeys().length,wl=wod?[...wod.a].length:0;
  const fresh=!S.xp&&!Object.keys(S.done).length;
  const curL=curIdx<0?null:LESSONS[curIdx],gl=Math.max(1,Math.round(S.goal/10)),dl=Math.min(gl,Math.floor(tx/10));
  /* Новичок видит приветствие: кто такой Циро и один вопрос, с чего начать. Цель дня спрашиваем в конце первого урока (разбор Дизайнера 29.11, решение 1). */
  const heroHtml=fresh?`<section class="hero welcome${nyHeroCls()}">${nyHeroFx()}
    <div class="hero-tx"><div class="hy"><span class="hy-top"><b>Բարև!</b>${spk('Բարև','sm')}</span><span class="tr">Привет! Я Циро, армянский абрикос</span></div><p>Научу читать и писать по-армянски. Уроки короткие, по 3–5 минут.</p></div>
    <button class="hero-ciro" id="ciro" aria-label="Циро, нажми — поздоровается">${mascot('happy','m-idle')}</button>
    <div class="w-start"><span>Вы уже знаете армянские буквы?</span>
     <button class="btn cta" id="cta">Нет, начать с нуля</button>
     <button class="btn w-test" id="place">Знаю часть, пройти тест</button>
     <small>Тест займёт пару минут и откроет знакомые уроки</small></div></section>`
   :`<section class="hero hc tod-${g.tod}${nyHeroCls()}">${nyHeroFx()}
    <div class="hero-tx"><div class="hy"><span class="hy-top"><b>${g.hy}!</b>${spk(g.hy,'sm')}</span><span class="tr">${curL?esc(stepOf(curL)):g.tr}</span></div>${stt.mood!=='happy'?`<p>${stt.t}</p>`:''}</div>
    <button class="hero-ciro" id="ciro" aria-label="Циро, нажми — поздоровается">${mascot(stt.mood,'m-idle')}</button>
    ${curL?`<div class="hc-next"><span class="hc-tile ${curL.g.length>2?'w':''}" aria-hidden="true">${esc(curL.g)}</span><span><small>Следующий урок</small><b>${esc(curL.t)}</b></span></div>`:''}
    <button class="btn cta" id="cta" aria-label="${esc(ctaLabel)}">${curIdx<0?'Тренировка':'Продолжить урок'}</button>
    <div class="goal"><div class="bar ${pct>=100?'good':''}" role="img" aria-label="Цель дня: ${dl} из ${gl} ${plural(gl,'урока','уроков','уроков')}"><i style="width:${pct}%"></i></div><b>Цель дня ${dl} из ${gl}</b></div></section>`;
  let html=`<div class="home">${whatsNew()}${heroHtml}
   <div class="quick">
    ${wod?`<div class="qc wod" id="wod" role="button" tabindex="0" aria-label="Слово дня: послушать"><span class="qtx"><span class="lbl">Слово дня</span><span class="w arm ${wl>8?'xs':wl>5?'sm':''}">${esc(wod.a)}</span><span class="m">«${esc(wod.r)}» — ${esc(wod.m)}</span></span><span class="spk" data-say="${esc(wod.a)}" aria-hidden="true">${SPK_SVG}</span></div>`:`<div class="qc"><span class="lbl">Слово дня</span><span class="w">скоро</span><span class="m">появится после первых букв</span></div>`}
    ${S.xp?dqMini():''}
   </div>
   <button class="tile2 fact" id="fact">${mascot('think')}<span class="tx"><span class="lbl">Циро знает</span><span class="ft" id="fact-t">${FACTS[S.factI%FACTS.length]}</span><span class="more">Нажми — расскажу ещё</span></span></button>
   ${Object.keys(S.done).length?`<button class="prac-row" id="prac"><span class="pr-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 0 1 13.7-5.6M20 12a8 8 0 0 1-13.7 5.6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M18.5 2.5v4.2h-4.2M5.5 21.5v-4.2h4.2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="pr-tx"><b>Тренировка</b><span>${due?`${due>30?'30+':due} ${plural(due,'слово','слова','слов')} пора повторить`:'10 заданий, +5 XP и сердце'}</span></span><span class="pr-go" aria-hidden="true">›</span></button>`:''}
   ${S.xp?abcStrip():''}</div>
  ${fresh?`<a class="box ch-row" href="${CHANNEL}" target="_blank" rel="noopener" data-ch-row><span class="ch-ico" aria-hidden="true">📣</span><span><b>Загляни в канал Циро</b><small>Там много интересного: новости, новые уроки и истории</small></span><span class="ch-go" aria-hidden="true">›</span></a>`:''}
  <div class="units">`;
  const curUnit=curIdx<0?-1:LESSONS[curIdx].unit;
  /* Закрытые разделы дальше ближайшего — одной карточкой «Ещё N разделов впереди» (до нажатия «Показать все») */
  const ahead=curUnit<0||AHEAD?[]:UNITS.map((u,ui)=>ui).filter(ui=>ui>curUnit+1&&!EXPANDED.has(ui)&&UNITS[ui].lessons.every(l=>!unlocked(LESSONS.indexOf(l))));
  UNITS.forEach((u,ui)=>{const dn=u.lessons.filter(l=>S.done[l.id]).length,all=dn===u.lessons.length,locked=u.lessons.every(l=>!unlocked(LESSONS.indexOf(l)));
    if(ahead.length>1&&ahead.includes(ui)){if(ui===ahead[0]){const ts=ahead.map(i=>UNITS[i].t);
      html+=`<section class="unit"><button class="ahead" id="ahead" aria-expanded="false"><b>Ещё ${ahead.length} ${plural(ahead.length,'раздел','раздела','разделов')} впереди</b><span>${esc(ts.slice(0,6).join(', '))}${ts.length>6?' и другие':''}</span><em>Показать все</em></button></section>`}return}
    const compact=!EXPANDED.has(ui)&&((all&&ui!==curUnit)||(locked&&curUnit>=0&&ui>curUnit+1));
    if(compact){html+=`<section class="unit" style="--band:var(--b${ui%4})"><button class="band mini ${all?'fin':'lock'}" data-exp="${ui}" aria-expanded="false"><span class="mi-ic">${all?'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>':'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 10V7a5 5 0 0 1 10 0v3h1v11H6V10zm2 0h6V7a3 3 0 0 0-6 0z"/></svg>'}</span><span class="mi-tx"><span class="k">${u.k}</span><b>${esc(u.t)}</b></span><span class="mi-r">${all?'Пройден':`${u.lessons.length} ${plural(u.lessons.length,'урок','урока','уроков')}`}<svg viewBox="0 0 24 24"><path d="M7 10l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span></button></section>`;return}
    if(u.alpha){html+=alphaSteps(u,curIdx);return}
    html+=`<section class="unit step" style="--band:var(--b${ui%4})"><div class="sp-h"><span>${u.k} · ${dn} из ${u.lessons.length}</span><span class="sp-side">${u.lessons.some(l=>l.teach)?`<button class="guide" data-guide="${ui}">Правило</button>`:''}${EXPANDED.has(ui)?`<button class="guide" data-col="${ui}" aria-label="Свернуть раздел">Свернуть</button>`:''}</span></div><h3>${esc(u.t)}</h3><p class="sp-d">${esc(u.d)}</p><div class="nodes">${u.lessons.map(l=>lessonRow(l,curIdx)).join('')}</div></section>`});
  html+=`</div><p class="homefoot">Есть идея или нашли ошибку? <a href="${CONTACT.url}" target="_blank" rel="noopener">Напишите @${CONTACT.tg}</a></p>`;
  $('#view').innerHTML=html;
  document.querySelectorAll('.node[data-l],.step-done').forEach(b=>b.onclick=()=>lessonSheet(+b.dataset.l));
  {const sa=$('#steps-all');if(sa)sa.onclick=()=>{STEPS_ALL=true;const y=window.scrollY;renderLearn();window.scrollTo(0,y)}}
  document.querySelectorAll('[data-guide]').forEach(b=>b.onclick=()=>guideSheet(+b.dataset.guide));
  $('#ciro').onclick=()=>{bounce($('#ciro .mascot'));say(g.hy)};
  $('#fact').onclick=()=>{S.factI=(S.factI+1)%FACTS.length;save();$('#fact-t').innerHTML=FACTS[S.factI];bounce($('#fact .mascot'))};
  wireDq();
  const pb=$('#place');if(pb)pb.onclick=startPlacement;
  $('#cta').onclick=()=>{if(curIdx<0)return startPractice();if(hearts()>0)startLesson(LESSONS[curIdx],false);else lessonSheet(curIdx)};
  const pr=$('#prac');if(pr)pr.onclick=startPractice;
  const wd=$('#wod');if(wd){wd.onclick=()=>say(wod.a);wd.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();say(wod.a)}}}
  wireNews();
  {const ch=$('[data-ch-row]');if(ch)ch.addEventListener('click',()=>track('channel','welcome'))}   /* новичок видит канал до первого урока */
  {const ah=$('#ahead');if(ah)ah.onclick=()=>{AHEAD=true;const y=window.scrollY;renderLearn();window.scrollTo(0,y)}}
  document.querySelectorAll('[data-exp]').forEach(b=>b.onclick=()=>{EXPANDED.add(+b.dataset.exp);const y=window.scrollY;renderLearn();window.scrollTo(0,y)});
  document.querySelectorAll('[data-col]').forEach(b=>b.onclick=()=>{EXPANDED.delete(+b.dataset.col);const y=window.scrollY;renderLearn();window.scrollTo(0,y)});
  setupJump();
}
const EXPANDED=new Set();let AHEAD=false,STEPS_ALL=false;   // «Показать все» под путём, «Все» шаги алфавита
/* Путь уроков списком (макет главной 13.12): текущий урок крупно со словом «Сейчас», остальные — кружок с буквой и название */
function lessonRow(l,curIdx){const gi=LESSONS.indexOf(l),open=unlocked(gi),done=S.done[l.id]||0,cur=gi===curIdx,upd=cur&&!done&&updGap(gi);
  const g=esc(l.g),cls=`node ${done?'done':open?'open':'lock'}${cur?' cur':''}`,lab=`${esc(l.t)}${open?'':' (закрыто)'}`;
  const stars=done?`<span class="lv" aria-hidden="true">${[0,1,2].map(i=>`<b class="${i<Math.min(3,done)?'on':''}"></b>`).join('')}</span>`:'';
  if(cur)return `${upd?`<div class="ciro-say upd">${mascot('happy','m-idle')}<div class="bubble"><p><b>Я обновился!</b> Здесь есть новенькое, пройдите этот урок.</p></div></div>`:''}<button class="${cls}" data-l="${gi}" aria-label="${lab}"><span class="stone ${l.g.length>2?'w':''}">${g}</span><span class="nd-tx"><small>Сейчас</small><b>${esc(l.t)}</b>${stars}</span><span class="nd-go">${done?'Повторить':'Начать'}</span></button>`;
  return `<button class="${cls}" data-l="${gi}" aria-label="${lab}"><span class="stone ${l.g.length>2?'w':''}">${g}</span><span class="nd-tx"><b>${esc(l.t)}</b>${stars}</span></button>`}
/* Алфавит по шагам: пройденный шаг одной строкой, текущий и следующий открыты, дальние — одной карточкой «Ещё N шагов» */
function alphaSteps(u,curIdx){const steps=[];u.lessons.forEach(l=>{if(l.sub||!steps.length)steps.push({sub:l.sub,ls:[]});steps[steps.length-1].ls.push(l)});
  const cs=steps.findIndex(st=>st.ls.some(l=>LESSONS.indexOf(l)===curIdx));let out='<section class="unit alpha">',far=[];
  steps.forEach((st,si)=>{const dn=st.ls.filter(l=>S.done[l.id]).length,all=dn===st.ls.length,n=st.sub.n;
    if(all&&si!==cs&&!STEPS_ALL){out+=`<button class="step-done" data-l="${LESSONS.indexOf(st.ls[0])}" aria-label="Шаг ${n}: ${esc(st.sub.t)}, пройден. Повторить"><span class="sd-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="sd-tx"><b>Шаг ${n} · ${esc(st.sub.t)}</b><small>пройден, ${st.ls.length} ${plural(st.ls.length,'урок','урока','уроков')}</small></span><span class="sd-go">Повторить</span></button>`;return}
    if(cs>=0&&si>cs+1&&!STEPS_ALL){far.push(st);return}
    out+=`<div class="step"><div class="sp-h"><span>Шаг ${n} из ${steps.length}</span><span class="sp-l arm" aria-hidden="true">${st.sub.letters.replace(/ /g,'')}</span></div><h3>${esc(st.sub.t)}</h3><div class="nodes">${st.ls.map(l=>lessonRow(l,curIdx)).join('')}</div></div>`});
  if(far.length)out+=`<button class="steps-ahead" id="steps-all">${mascot('wow')}<span class="sa-tx"><b>Ещё ${far.length} ${plural(far.length,'шаг','шага','шагов')} до конца алфавита</b><small>${esc(far.map(st=>st.sub.t).join(', '))}</small></span><span class="sa-go">Все</span></button>`;
  return out+'</section>'}
let jumpObs=null;
function setupJump(){let fab=$('#jump');if(!fab){fab=document.createElement('button');fab.id='jump';fab.className='jump';fab.innerHTML='<svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>К уроку</span>';document.body.appendChild(fab)}
  if(jumpObs)jumpObs.disconnect();const cur=$('.node.cur');fab.hidden=true;if(!cur||!('IntersectionObserver' in window))return;
  fab.onclick=()=>cur.scrollIntoView({block:'center',behavior:'smooth'});
  let curIn=true,ctaIn=true,footIn=false;const foot=$('.homefoot');const upd=()=>{const onLearn=(location.hash.slice(1)||'learn')==='learn';fab.hidden=!onLearn||curIn||ctaIn||footIn};
  jumpObs=new IntersectionObserver(es=>{es.forEach(e=>{if(e.target===cur){curIn=e.isIntersecting;fab.classList.toggle('up',e.boundingClientRect.top<0)}else if(e.target===foot)footIn=e.isIntersecting;else ctaIn=e.isIntersecting});upd()});jumpObs.observe(cur);const cta=$('#cta');if(cta)jumpObs.observe(cta);if(foot)jumpObs.observe(foot)}
window.addEventListener('hashchange',()=>{const f=$('#jump');if(f&&(location.hash.slice(1)||'learn')!=='learn')f.hidden=true});
function sheet(inner,onClose){const root=$('#layer');const w=document.createElement('div');w.className='scrim';w.innerHTML=`<div class="sheet" role="dialog" aria-modal="true">${inner}</div>`;root.appendChild(w);document.body.classList.add('locked');
  const close=()=>{w.remove();if(!root.children.length)document.body.classList.remove('locked');document.removeEventListener('keydown',k);onClose&&onClose()};
  const k=e=>{if(e.key==='Escape')close()};document.addEventListener('keydown',k);
  w.onclick=e=>{if(e.target===w)close()};w.querySelectorAll('[data-close]').forEach(b=>b.onclick=close);
  const f=w.querySelector('.btn,[data-close]');f&&f.focus();return {el:w,close}}
function lessonSheet(i){const l=LESSONS[i],u=UNITS[l.unit],open=unlocked(i),done=S.done[l.id]||0,h=hearts();
  let body;
  if(!open)body=`<p>Этот урок откроется после предыдущих. Если вы уже уверены в этих темах, можно открыть все уроки в профиле.</p><button class="btn plain" data-close>Понятно</button>`;
  else if(h===0)body=`${ciroSay('sleep',`<p>Сердечки отдыхают. Новое появится через ${Math.ceil((REGEN-(Date.now()-S.heartsTs))/60000)} мин.</p><p>А пока давай потренируемся на пройденном — за это дам одно сердце.</p>`)}<button class="btn" id="prac">Тренировка · +1 сердце</button>`;
  else body=`${ciroSay(done?'wink':'happy',done?'<p>Повторим? Так материал запомнится надолго.</p>':'<div class="hy"><b>Սկսե՛նք!</b><span class="tr">Начнём!</span></div>')}<p style="margin:0;color:var(--muted)">${u.k} · ${esc(u.t)} · уровень урока ${Math.min(3,done)} из 3</p><p style="margin:0">${done?'Повторение тоже даёт XP.':'За прохождение: +10 XP, без ошибок ещё +5.'}</p><button class="btn" id="go">${done?'Повторить':'Начать'} · +10 XP</button>`;
  const s=sheet(`<div class="sheet-top"><h3>${esc(l.t)}</h3><button class="x" data-close aria-label="Закрыть">✕</button></div>${body}`);
  const go=s.el.querySelector('#go');if(go)go.onclick=()=>{s.close();startLesson(l,false)};
  const pr=s.el.querySelector('#prac');if(pr)pr.onclick=()=>{s.close();startPractice()};
}
function guideSheet(ui){const u=UNITS[ui];
  const content=u.alpha?`<div class="teach">${LETTERS.filter(l=>u.alpha===true||l.L===u.alpha).map(l=>`<p><b style="font-family:var(--f-display);font-size:22px">${l.U}${l.U!==l.k?' '+l.k:''}</b> — «${esc(l.s)}». ${esc(tipOf(l))}</p>`).join('')}</div>`
    :u.lessons.map(l=>`<h4 style="margin:6px 0 0">${esc(l.t)}</h4><div class="teach">${l.teach}</div>`).join('');
  sheet(`<div class="sheet-top"><h3>${esc(u.t)}</h3><button class="x" data-close aria-label="Закрыть">✕</button></div>${content}<button class="btn plain" data-close>Закрыть</button>`)}
