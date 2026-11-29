/* Вкладка «Истории»: личности и события армянской истории.
   История идёт по шагам: «Рассказ» (по-русски с лентой дат или целиком по-армянски) → «Слова» (главные слова истории) →
   «Читаем» (карточки на армянском, перевод по нажатию) → «Вопросы» (за них Циро получает костюм).
   Открыта, когда выучены все буквы (или включено «Открыть все уроки»). */
const storiesOpen=()=>S.unlockAll||LETTERS.every(letterLearned);
const stRead=id=>Math.max(0,S.stR[id]|0);
const stDone=id=>!!S.stQ[id];
const ST_KINDS=[['person','Люди'],['event','События']];
/* «Скоро»: у людей — [имя, имя по-армянски] (первая буква армянского имени идёт на каменную плитку) */
const ST_SOON={person:[['Месроп Маштоц','Մեսրոպ Մաշտոց'],['Комитас','Կոմիտաս'],['Андраник Озанян','Անդրանիկ']],event:['Создание алфавита · 405','Аварайрская битва · 451','Сардарапатская битва · 1918']};
const ST_STEPS=[['about','Рассказ'],['words','Слова'],['read','Читаем'],['quiz','Вопросы']];
let STC={id:null,i:0,all:false,step:'about'},ST_KIND='person',ST_LANG='ru',ST_HYALL=false;
const stNote=t=>{let e=$('#st-msg');if(!e){e=document.createElement('p');e.id='st-msg';e.className='note st-msg';e.setAttribute('role','status');$('.st-steps').after(e)}e.textContent=t};
const stCos=st=>HISTC.find(x=>x.st===st.id)||{};
/* Картинка истории: у событий — своя (img), у людей — Циро в костюме героя */
const stArt=(s,mood,cls)=>s.img?`<img class="st-img" src="${s.img}" alt="${esc(s.alt||s.t)}" loading="lazy" decoding="async">`:mascot(mood,cls||'',stCos(s).id);
function renderStories(sub){const ST=STORIES.find(x=>x.id===sub);
  if(!storiesOpen())return storyTeaser();
  if(!ST)return storyList();
  if(STC.id!==ST.id){STC={id:ST.id,i:Math.min(stRead(ST.id),ST.cards.length-1),all:false,step:stRead(ST.id)?'read':'about'};ST_MAPL=0;ST_MAPP=null}
  const n=ST.cards.length,step=STC.step;
  const body=step==='about'?stAbout(ST):step==='words'?stWords(ST):stRead_(ST);
  $('#view').innerHTML=`<div class="stx">
    <a class="ph-back" href="#stories">← Все истории</a>
    <div class="seg st-steps" role="tablist" aria-label="Шаги истории">${ST_STEPS.map(([k,t],j)=>`<button role="tab" data-s="${k}" aria-selected="${k===step}" ${k==='quiz'&&stRead(ST.id)<n&&!stDone(ST.id)?'aria-disabled="true"':''}><b>${j+1}</b>${t}</button>`).join('')}</div>
    ${body}</div>`;
  document.querySelectorAll('.st-steps button').forEach(b=>b.onclick=()=>{const k=b.dataset.s;
    if(k==='quiz'){if(stRead(ST.id)<n&&!stDone(ST.id)){stNote('Вопросы откроются, когда дочитаете карточки. Осталось '+(n-stRead(ST.id))+'.');return}return storyQuiz(ST)}
    STC.step=k;renderStories(ST.id);scrollTo(0,0)});
  const nx=$('#st-to');if(nx)nx.onclick=()=>{STC.step=nx.dataset.s;renderStories(ST.id);scrollTo(0,0)};
  if(step==='read')wireRead(ST);
  if(step==='about')wireAbout(ST)}
/* Вкладка закрыта: кольцо прогресса букв, обложки историй под замком и что будет дальше */
/* Карточки «скоро» о людях: каменная плитка с первой буквой армянского имени */
function stSoonP(){return `<div class="st-soonp">${ST_SOON.person.map(([t,hy])=>`<div class="st-sc"><span class="ini" aria-hidden="true">${esc([...hy][0])}</span><b>${esc(t)}</b><span class="arm">${esc(hy)}</span></div>`).join('')}</div>`}
function stAsk(){return `<a class="st-ask" href="${CONTACT.url}" target="_blank" rel="noopener">${mascot('think','',null)}<span>Чью историю добавить дальше? Напишите автору, Циро передаст.</span></a>`}
function storyTeaser(){const kn=LETTERS.filter(letterLearned).length,N=LETTERS.length,left=N-kn,C=2*Math.PI*44,les=LESSONS.filter(l=>l.abc&&!/w$/.test(l.id)&&!S.done[l.id]).length;
  $('#view').innerHTML=`<div class="stx">
   <section class="st-lock"><svg class="st-ring" viewBox="0 0 104 104" role="img" aria-label="Выучено ${kn} из ${N} букв"><circle cx="52" cy="52" r="44" class="bg"/><circle cx="52" cy="52" r="44" class="fg" stroke-dasharray="${(C*kn/N).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 52 52)"/><text x="52" y="52" class="n">${kn}</text><text x="52" y="69" class="d">из ${N}</text></svg>
    <div><h2>Истории откроются через ${left} ${plural(left,'букву','буквы','букв')}</h2><p>${les?`Это примерно ${les} ${plural(les,'урок','урока','уроков')}. `:''}Читаем по-армянски о героях и событиях армянской истории.</p></div></section>
   <div class="st-tgrid">${STORIES.map(s=>`<div class="st-tc on${s.img?' ev':''}"><span class="st-lk" aria-hidden="true">${IC.lock||'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 10V7a5 5 0 0 1 10 0v3h1v11H6V10zm2 0h6V7a3 3 0 0 0-6 0z"/></svg>'}</span>${s.img?`<span class="st-ti">${stArt(s)}</span>`:mascot('happy','',stCos(s).id)}<b>${esc(s.t)}</b><span class="arm">${esc(s.hy)}</span><em>${s.kind==='event'?'Событие':'+ костюм для Циро'}</em></div>`).join('')}
</div>
   <p class="st-soonh">Скоро в приложении</p>${stSoonP()}
   <button class="btn" id="st-go">Учить буквы дальше</button></div>`;
  $('#st-go').onclick=()=>{location.hash='learn'}}
function storyList(){const kind=ST_KIND,list=STORIES.filter(s=>(s.kind||'person')===kind);
  $('#view').innerHTML=`<div class="stx">
    <div class="st-intro">${ciroSay('happy',`<p><b>Истории.</b> Люди и события армянской истории. Сначала коротко по-русски, потом читаем по-армянски. Нажмите на предложение, и появится перевод.</p><p>Дочитайте историю и ответьте на вопросы. За истории о людях Циро получит костюм героя.</p>`)}</div>
    <div class="seg st-kinds" role="group" aria-label="Что читать">${ST_KINDS.map(([k,t])=>`<button data-k="${k}" aria-pressed="${k===kind}">${t}</button>`).join('')}</div>
    ${list.length?`<div class="st-grid">${list.map(s=>{const n=s.cards.length,r=Math.min(stRead(s.id),n);return `<button class="st-card" data-st="${s.id}"><span class="st-art">${stArt(s,stDone(s.id)?'cheer':'happy')}</span><span class="st-tx"><b>${esc(s.t)}</b><span class="arm hy">${esc(s.hy)}</span><span class="d">${esc(s.years)} · ${esc(s.d)}</span><span class="st-pr"><i style="width:${Math.round(r/n*100)}%"></i></span><em>${stDone(s.id)?'Прочитано, костюм получен':r?`Прочитано ${r} из ${n}`:'Новая история'}</em></span></button>`}).join('')}</div>`:''}
    ${kind==='person'?`<p class="st-soonh">Скоро в приложении</p>${stSoonP()}${stAsk()}`:(ST_SOON[kind]||[]).length?`<div class="box st-soon"><h3>Скоро</h3><div class="st-soon-l">${ST_SOON[kind].map(t=>`<span>${esc(t)}</span>`).join('')}</div></div>${stAsk()}`:list.length?`<p class="note" style="text-align:center">Скоро будут новые истории.</p>`:''}
  </div>`;
  document.querySelectorAll('.st-kinds button').forEach(b=>b.onclick=()=>{ST_KIND=b.dataset.k;storyList()});
  document.querySelectorAll('.st-card').forEach(b=>b.onclick=()=>{location.hash='stories/'+b.dataset.st})}
/* Шаг 1: рассказ по-русски — обложка, абзацы, лента дат */
function stAbout(ST){const hy=ST_LANG==='hy';
  return `<section class="st-cover${ST.img?' light':''}"><span class="st-cov-art">${stArt(ST,'happy','m-idle')}</span><div><span class="k">${ST.kind==='event'?'Событие':'Личность'} · ${esc(ST.years)}</span><h2>${esc(ST.t)}</h2><span class="arm hy">${esc(ST.hy)}</span><p>${esc(ST.d)}</p></div></section>
   <div class="st-lang" role="group" aria-label="Язык рассказа"><button data-l="ru" aria-pressed="${!hy}">По-русски</button><button data-l="hy" aria-pressed="${hy}"><span class="arm">Հայերեն</span></button></div>
   ${hy?stAboutHy(ST):`<section class="box st-about">${(ST.about||[]).map(p=>`<p>${esc(p)}</p>`).join('')}</section>
   ${ST.time?`<section class="box"><h3>Главные даты</h3><ol class="st-time">${ST.time.map(([y,t])=>`<li><b>${esc(y)}</b><span>${esc(t)}</span></li>`).join('')}</ol></section>`:''}`}
   ${!hy&&typeof STMAPS!=='undefined'&&STMAPS[ST.id]?stMap(STMAPS[ST.id]):''}
   <button class="btn st-next1" id="st-to" data-s="words">Дальше: слова истории</button>`}
/* Интерактивная карта к истории: слои-периоды (кнопки) и города (нажатие — подпись). Данные: data/maps.js */
let ST_MAPL=0,ST_MAPP=null;
function stMap(m){const L=m.layers[ST_MAPL]||m.layers[0],P=ST_MAPP&&m.points.find(p=>p.id===ST_MAPP);
  const lbl=p=>`<text class="sm-l" x="${p.a==='l'?p.xy[0]-5:p.xy[0]+5}" y="${p.xy[1]+(p.dy||0)}" text-anchor="${p.a==='l'?'end':'start'}">${esc(p.t)}</text>`;
  return `<section class="box st-map"><h3>Карта</h3>
   <div class="st-lang sm-tabs" role="group" aria-label="Период">${m.layers.map((l,i)=>`<button data-ml="${i}" aria-pressed="${l===L}">${esc(l.t)}</button>`).join('')}</div>
   <svg class="sm-svg" viewBox="0 0 ${m.w} ${m.h}" role="img" aria-label="Карта: ${esc(L.t)}. ${esc(L.d)}">
    <defs><pattern id="sm-h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V5" class="sm-hl"/></pattern></defs>
    <rect class="sm-sea" width="${m.w}" height="${m.h}"/>
    ${Object.values(m.base).map(d=>`<path class="sm-land" d="${d}"/>`).join('')}
    ${L.area?`<path class="sm-area" d="${L.area}"/>`:''}${L.hatch?`<path class="sm-hatch" d="${L.hatch}"/>`:''}${L.line?`<path class="sm-line" d="${L.line}"/>`:''}${L.dash?`<path class="sm-dash" d="${L.dash}"/>`:''}
    ${(L.cities||[]).map(c=>`<circle class="sm-c" cx="${c.xy[0]}" cy="${c.xy[1]}" r="2"/><text class="sm-cl" x="${c.xy[0]+4}" y="${c.xy[1]+3}">${esc(c.t)}</text>`).join('')}
    <text class="sm-seal" x="${m.seaXY[0]}" y="${m.seaXY[1]}">${esc(m.sea)}</text>
    ${m.points.map(p=>`<g class="sm-p${p.id===ST_MAPP?' on':''}" data-mp="${p.id}" role="button" tabindex="0" aria-label="${esc(p.t)}${p.now?' ('+esc(p.now)+')':''}: ${esc(p.d)}"><circle cx="${p.xy[0]}" cy="${p.xy[1]}" r="9" class="sm-hit"/><circle cx="${p.xy[0]}" cy="${p.xy[1]}" r="3.2" class="sm-dot"/>${lbl(p)}</g>`).join('')}
   </svg>
   <p class="sm-cap" aria-live="polite">${P?`<b>${esc(P.t)}</b>${P.now?` <span>(${esc(P.now)})</span>`:''}. ${esc(P.d)}`:esc(L.d)}</p>
   <p class="note sm-note">${esc(m.note)} Нажмите на город, и появится подпись.</p></section>`}
/* Рассказ целиком по-армянски: тот же текст, что в карточках, сплошным чтением; перевод — по нажатию на предложение */
function stAboutHy(ST){return `<section class="box st-hytext">
   <p class="note" style="margin:0">Нажмите на предложение, и появится перевод.</p>
   ${ST.cards.map(c=>`<h3 class="arm">${esc(c.hy)} <small>${esc(c.ru)}</small></h3><p>${c.s.map(x=>`<span class="st-hs ${ST_HYALL?'open':''}" role="button" tabindex="0" aria-expanded="${ST_HYALL}"><span class="arm hy">${esc(x[0])}</span><span class="ru">${esc(x[1])}</span></span>`).join(' ')}</p>`).join('')}
   <button class="link st-all" id="st-hyall">${ST_HYALL?'Скрыть перевод':'Показать весь перевод'}</button></section>`}
function wireAbout(ST){
  document.querySelectorAll('.st-lang [data-l]').forEach(b=>b.onclick=()=>{if(ST_LANG===b.dataset.l)return;ST_LANG=b.dataset.l;renderStories(ST.id)});
  document.querySelectorAll('.st-hs').forEach(b=>{const t=()=>{const o=!b.classList.contains('open');b.classList.toggle('open',o);b.setAttribute('aria-expanded',o)};
    b.onclick=t;b.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();t()}}});
  const a=$('#st-hyall');if(a)a.onclick=()=>{ST_HYALL=!ST_HYALL;renderStories(ST.id)}
  document.querySelectorAll('[data-ml]').forEach(b=>b.onclick=()=>{ST_MAPL=+b.dataset.ml;ST_MAPP=null;const y=scrollY;renderStories(ST.id);scrollTo(0,y)});
  document.querySelectorAll('[data-mp]').forEach(g=>{const f=()=>{ST_MAPP=ST_MAPP===g.dataset.mp?null:g.dataset.mp;const y=scrollY;renderStories(ST.id);scrollTo(0,y)};
    g.onclick=f;g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();f()}}})}
/* Шаг 2: главные слова — чтобы потом легче читалось */
function stWords(ST){return `<section class="box"><h3>Слова этой истории</h3><p class="note" style="margin:0">Они встретятся в карточках. Прочитайте каждое вслух.</p>
   <div class="st-words">${(ST.words||[]).map(w=>`<div class="st-w"><span class="arm">${esc(w[0])}</span>${spk2(w[0])}<span class="r">«${esc(w[1])}»</span><span class="m">${esc(w[2])}</span></div>`).join('')}</div></section>
   <button class="btn" id="st-to" data-s="read">Дальше: читаем по-армянски</button>`}
/* Шаг 3: карточки на армянском */
function stRead_(ST){const n=ST.cards.length,i=STC.i,c=ST.cards[i],last=i===n-1;
  S.stR[ST.id]=Math.max(stRead(ST.id),i+1);save();
  return `<div class="st-head"><span class="st-n">Карточка ${i+1} из ${n}</span></div>
    <div class="st-dots" aria-hidden="true">${ST.cards.map((_,k)=>`<i class="${k<i?'on':k===i?'cur':''}"></i>`).join('')}</div>
    <article class="st-page">
     <span class="chip st-when arm">${esc(c.when)}</span>
     <h2 class="arm">${esc(c.hy)}</h2><p class="st-ru">${esc(c.ru)}</p>
     <div class="st-ss">${c.s.map((x,k)=>`<button class="st-s ${STC.all?'open':''}" data-k="${k}" aria-expanded="${STC.all}"><span class="arm hy">${esc(x[0])}</span><span class="ru">${esc(x[1])}</span></button>`).join('')}</div>
     <button class="link st-all" id="st-all">${STC.all?'Скрыть перевод':'Показать весь перевод'}</button>
    </article>
    <div class="st-nav"><button class="btn plain" id="st-prev" ${i?'':'disabled'}>Назад</button><button class="btn" id="st-next">${last?'Ответить на вопросы':'Дальше'}</button></div>
    ${i===0?`<p class="note">Нажмите на предложение, и появится перевод.</p>`:''}`}
function wireRead(ST){const n=ST.cards.length,last=STC.i===n-1;
  document.querySelectorAll('.st-s').forEach(b=>b.onclick=()=>{const o=!b.classList.contains('open');b.classList.toggle('open',o);b.setAttribute('aria-expanded',o)});
  $('#st-all').onclick=()=>{STC.all=!STC.all;renderStories(ST.id)};
  $('#st-prev').onclick=()=>{if(STC.i>0){STC.i--;STC.all=false;renderStories(ST.id);scrollTo(0,0)}};
  $('#st-next').onclick=()=>{if(last)return storyQuiz(ST);STC.i++;STC.all=false;renderStories(ST.id);scrollTo(0,0)}}
function storyQuiz(st){track('story','quiz-'+st.id);
  const items=shuffle(st.quiz).map(x=>x.hy?CH('Что значит это слово?',x.hy,x.a,x.w,{bigCls:'word'}):CH('Вопрос по истории',x.q,x.a,x.w,{bigCls:'ru'}));
  startLesson({id:'story',t:st.t,story:st.id,gen:()=>items},true)}
function finishStory(){LS.state='end';const st=STORIES.find(x=>x.id===LS.lesson.story),c=HISTC.find(x=>x.st===st.id),first=!stDone(st.id);
  S.stQ[st.id]=1;if(first)addXP(10);const newA=checkAch();save();syncU();track('story','done-'+st.id);
  $('#lprog').style.width='100%';
  $('#ex').innerHTML=`<div class="end"><span id="end-ciro">${mascot('cheer','m-jump',c&&c.id)}</span><h2>${first?'История прочитана!':'Отлично, всё помните!'}</h2>
   <div class="bubble">${c?`<p><b>${first?'Новый костюм':'Костюм'}: «${esc(c.t)}».</b> ${esc(c.d)}.</p>`:''}<p>${first?'+10 XP. ':''}Скоро здесь появятся новые истории.</p></div>
   ${c?`<button class="btn sm" data-wear="${c.id}" ${S.outfit===c.id?'disabled':''}>${S.outfit===c.id?'Надето':'Надеть костюм'}</button>`:''}
   ${newA.length?`<div class="achv-new">${newA.map(a=>`<button class="chip ach-sh" data-ach="${a.id}">${IC[a.ic]} ${esc(a.t)} <u>Поделиться</u></button>`).join('')}</div>`:''}</div>`;
  $('#lfoot').className='l-foot';foot(`<span></span><button class="btn" id="nxt">К историям</button>`);
  tapNext($('#nxt'),()=>{location.hash='stories';closeLesson()});
  wireWear('#end-ciro');document.querySelectorAll('.ach-sh').forEach(b=>b.onclick=()=>achShare(b.dataset.ach));
  if(first){sWin();confetti()}}
