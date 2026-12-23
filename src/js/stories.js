/* Вкладка «Истории»: личности и события армянской истории.
   История идёт по шагам: «Рассказ» (по-русски с лентой дат или целиком по-армянски) → «Слова» (главные слова истории) →
   «Читаем» (карточки на армянском, перевод по нажатию) → «Вопросы» (за них Циро получает костюм).
   Открыта всем с 16.12 (просьба Гайка): раньше была закрыта до конца алфавита. */
const stRead=id=>Math.max(0,S.stR[id]|0);
const stDone=id=>!!S.stQ[id];
/* «Скоро»: у людей — [имя, имя по-армянски] (первая буква армянского имени идёт на каменную плитку) */
const ST_SOON={person:[['Месроп Маштоц','Մեսրոպ Մաշտոց'],['Комитас','Կոմիտաս'],['Андраник Озанян','Անդրանիկ']]};
const ST_STEPS=[['about','Рассказ'],['words','Слова'],['read','Читаем'],['quiz','Вопросы']];
let STC={id:null,i:0,all:false,step:'about'},ST_LANG='ru',ST_HYALL=false;
const stNote=t=>{let e=$('#st-msg');if(!e){e=document.createElement('p');e.id='st-msg';e.className='note st-msg';e.setAttribute('role','status');$('.st-steps').after(e)}e.textContent=t};
const stCos=st=>HISTC.find(x=>x.st===st.id)||{};
function renderStories(sub){const ST=STORIES.find(x=>x.id===sub);
  if(!ST)return storyList();
  if(STC.id!==ST.id){STC={id:ST.id,i:Math.min(stRead(ST.id),ST.cards.length-1),all:false,step:stRead(ST.id)?'read':'about'};ST_MAPL=0;ST_MAPP=null}
  const n=ST.cards.length,step=STC.step;
  const body=step==='about'?stAbout(ST):step==='words'?stWords(ST):stRead_(ST);
  $('#view').innerHTML=`<div class="stx pg">
    ${stCover(ST,true)}
    <div class="seg st-steps" role="tablist" aria-label="Шаги истории">${ST_STEPS.map(([k,t],j)=>`<button role="tab" data-s="${k}" aria-selected="${k===step}" ${k==='quiz'&&stRead(ST.id)<n&&!stDone(ST.id)?'aria-disabled="true"':''}><b>${j+1}</b>${t}</button>`).join('')}</div>
    ${body}</div>`;
  document.querySelectorAll('.st-steps button').forEach(b=>b.onclick=()=>{const k=b.dataset.s;
    if(k==='quiz'){if(stRead(ST.id)<n&&!stDone(ST.id)){stNote('Вопросы откроются, когда дочитаете карточки. Осталось '+(n-stRead(ST.id))+'.');return}return storyQuiz(ST)}
    STC.step=k;renderStories(ST.id);scrollTo(0,0)});
  const nx=$('#st-to');if(nx)nx.onclick=()=>{STC.step=nx.dataset.s;renderStories(ST.id);scrollTo(0,0)};
  if(step==='read')wireRead(ST);
  if(step==='about')wireAbout(ST)}
/* Карточки «скоро» о людях: каменная плитка с первой буквой армянского имени */
function stSoonP(){return `<div class="st-soonp">${ST_SOON.person.map(([t,hy])=>`<div class="st-sc"><span class="ini" aria-hidden="true">${esc([...hy][0])}</span><b>${esc(t)}</b><span class="arm">${esc(hy)}</span></div>`).join('')}</div>`}
function stAsk(){return `<a class="st-ask" href="${CONTACT.url}" target="_blank" rel="noopener">${mascot('think','',null)}<span>Чью историю добавить дальше? Напишите автору, Циро передаст.</span></a>`}
/* Обложка истории: рисованный фон (cover в data/stories.js), у людей поверх стоит Циро в костюме героя.
   pg — большая обложка на странице истории, без него — карточка в списке. */
function stCover(s,pg){const n=s.cards.length,r=Math.min(stRead(s.id),n),done=stDone(s.id),wide=s.kind==='event';
  const tx=`<span class="cv-tx"><b>${esc(s.t)}</b><span class="arm">${esc(s.hy)}</span><small>${pg?`${esc(s.years)}. ${esc(s.d)}`:esc(s.d)}</small></span>${wide?'':mascot(done?'cheer':'happy',pg?'m-idle':'',stCos(s).id)}`;
  const st=`style="--img:url(${s.cover})${s.coverPos||''}"`;
  return pg?`<section class="cv pg ${wide?'wide':''}" ${st}><a class="cv-back" href="#stories" aria-label="Все истории">←</a>${tx}</section>`
   :`<button class="cv ${wide?'wide':''}" data-st="${s.id}" ${st}><span class="cv-n ${done?'done':''}">${done?'Прочитано':r?`${r} из ${n} карточек`:esc(s.years)}</span>${tx}</button>`}
function storyList(){$('#view').innerHTML=`<div class="stx"><h1 class="st2h">Истории</h1><p class="st2p">Сначала по-русски, потом читаем по-армянски. За героя Циро получит его костюм.</p>
   <div class="cvs">${STORIES.map(s=>stCover(s)).join('')}</div><h2 class="st2h" style="font-size:20px;margin-top:10px">Скоро</h2>${stSoonP()}${stAsk()}</div>`;
  document.querySelectorAll('.cv').forEach(b=>b.onclick=()=>{location.hash='stories/'+b.dataset.st})}
/* Шаг 1: рассказ по-русски — обложка, абзацы, лента дат */
function stAbout(ST){const hy=ST_LANG==='hy';
  return `<div class="st-lang" role="group" aria-label="Язык рассказа"><button data-l="ru" aria-pressed="${!hy}">По-русски</button><button data-l="hy" aria-pressed="${hy}"><span class="arm">Հայերեն</span></button></div>
   ${hy?stAboutHy(ST):`<section class="box st-about">${(ST.about||[]).map((p,i)=>{const k=i?0:p.search(/\.\s/)+1;return `<p>${k?`<span class="ld">${esc(p.slice(0,k))}</span>`:''}${esc(p.slice(k).trim())}</p>`}).join('')}</section>
   ${ST.time?`<section class="box"><h3>Главные даты</h3><ol class="st-time">${ST.time.map(([y,t])=>`<li><b>${esc(y)}</b><span>${esc(t)}</span></li>`).join('')}</ol></section>`:''}`}
   ${!hy&&typeof STMAPS!=='undefined'&&STMAPS[ST.id]?stMap(STMAPS[ST.id]):''}
   <button class="btn st-next1" id="st-to" data-s="words">Дальше: слова истории</button>`}
/* Интерактивная карта к истории: слои-периоды (кнопки) и города (нажатие — подпись). Данные: data/maps.js */
let ST_MAPL=0,ST_MAPP=null;
/* Рельеф — картинка img/stories/relief.webp в той же проекции, что и STMAPS; у каждого периода своё приближение */
const MAPVB=['150 28 200 160','168 12 226 181','0 0 400 250'];
function stMap(m){const L=m.layers[ST_MAPL]||m.layers[0],i=m.layers.indexOf(L),P=ST_MAPP&&m.points.find(p=>p.id===ST_MAPP),big=i===2;
  const show=big?p=>['yerevan','kars','tbilisi','batumi'].includes(p.id):p=>p.id!=='tbilisi'&&p.id!=='batumi';
  return `<section class="box st-map"><h3>Как менялась карта</h3>
   <div class="st-lang sm-tabs" role="group" aria-label="Период">${m.layers.map((l,j)=>`<button data-ml="${j}" aria-pressed="${l===L}">${esc(l.t)}</button>`).join('')}</div>
   <div class="sm-w"><svg class="sm-svg" viewBox="${MAPVB[i]}" role="img" aria-label="Карта: ${esc(L.t)}. ${esc(L.d)}">
    <defs><pattern id="sm-h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V5" class="sm-hl"/></pattern></defs>
    <image href="img/stories/relief.webp" width="400" height="250" preserveAspectRatio="none"/>
    ${L.area?`<path class="sm-area" d="${L.area}"/>`:''}${m.sevan?`<path class="sm-lake" d="${m.sevan}"/>`:''}${L.hatch?`<path class="sm-hatch" d="${L.hatch}"/>`:''}${L.line?`<path class="sm-line" d="${L.line}"/>`:''}${L.dash?`<path class="sm-dash" d="${L.dash}"/>`:''}
    <text class="sm-lk" x="320" y="${big?91:97}" text-anchor="middle" style="font-size:${big?9:6.5}px">Севан</text>${big?'<text class="sm-lk" x="60" y="26" style="font-size:12px">Чёрное море</text>':''}
    ${(L.cities||[]).map(c=>`<circle class="sm-c" cx="${c.xy[0]}" cy="${c.xy[1]}" r="2.6"/><text class="sm-cl" style="font-size:11.5px" x="${c.xy[0]+5}" y="${c.xy[1]+4}">${esc(c.t)}</text>`).join('')}
    ${m.points.filter(show).map(p=>`<g class="sm-p${p.id===ST_MAPP?' on':''}" data-mp="${p.id}" role="button" tabindex="0" aria-label="${esc(p.t)}: ${esc(p.d)}"><circle cx="${p.xy[0]}" cy="${p.xy[1]}" r="11" class="sm-hit"/><circle cx="${p.xy[0]}" cy="${p.xy[1]}" r="${big?3.4:2.5}" class="sm-dot"/><text class="sm-l" style="font-size:${big?11.5:7.2}px" x="${p.a==='l'?p.xy[0]-5:p.xy[0]+5}" y="${p.xy[1]+(p.dy||0)}" text-anchor="${p.a==='l'?'end':'start'}">${esc(p.t)}</text></g>`).join('')}
   </svg></div>
   <p class="sm-cap" aria-live="polite">${P?`<b>${esc(P.t)}</b>${P.now?` <span>(${esc(P.now)})</span>`:''}. ${esc(P.d)}`:esc(L.d)}</p>
   <p class="note sm-note">Нажмите на город. ${esc(m.note)}</p><p class="sm-src">Рельеф: Mapzen Terrain Tiles (AWS Open Data, USGS SRTM), Natural Earth</p></section>`}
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
