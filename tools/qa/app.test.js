/* Тесты приложения: каждый тест возвращает список проблем, пустой список — тест прошёл.
   Запуск: tools/qa/run.sh (соберёт, поднимет сервер и прогонит всё) или вручную:
     python3 src/build.py && python3 -m http.server 8765 &  node tools/qa/app.test.js [фильтр]
   Нужен Playwright (npm i playwright). Код выполняется прямо в собранном index.html, с его глобальными функциями. */
const {chromium,devices}=require('playwright');
const U=process.env.QA_URL||'http://localhost:8765/index.html';
const ONLY=process.argv[2]||'';
const T=[];const test=(name,fn)=>T.push({name,fn});

/* ---------- помощники, которые кладутся в страницу ---------- */
const HELPERS=()=>{
  window.__solve=function(correct=true){const ex=LS.cur;
    if(ex.type==='trace'&&document.getElementById('tr-skip')){document.getElementById('tr-skip').click();return 'trace'}
    if(LS.state==='info'||LS.state==='checked'){const n=document.getElementById('nxt');if(n&&!n.disabled){n.click();return 'next'}}
    if(ex.type==='teach'||ex.type==='letter'){document.getElementById('nxt').click();return 'teach'}
    if(ex.type==='choice'){let i=LS.opts.indexOf(ex.correct);if(!correct)i=LS.opts.findIndex(o=>o!==ex.correct);selectOpt(i);check();return 'choice'}
    if(ex.type==='build'){let ans=ex.answers[0];if(!correct)ans=ans.slice().reverse();const used=new Set();
      for(const tok of ans){const t=[...document.querySelectorAll('#bank .tile')].find(t=>ex.tiles[+t.dataset.i]===tok&&!used.has(t.dataset.i));if(!t)return 'NO-TILE '+tok;used.add(t.dataset.i);t.click()}check();return 'build'}
    if(ex.type==='match'){for(let i=0;i<ex.pairs.length;i++){document.querySelector(`.mi[data-s="L"][data-i="${i}"]`).click();document.querySelector(`.mi[data-s="R"][data-i="${i}"]`).click()}return 'match'}
    return 'UNKNOWN '+ex.type};
  window.__runLesson=function(l,practice){if(practice)startPractice();else startLesson(l,false);let steps=0;const bad=[];
    while(LS&&LS.state!=='end'&&steps++<400){const r=__solve(true);if(/NO-TILE|UNKNOWN/.test(r))bad.push(r)}
    if(!LS||LS.state!=='end')bad.push('не дошёл до конца');if(LS&&LS.mistakes)bad.push('ошибок при верных ответах: '+LS.mistakes);return bad};
  window.__fresh=function(o={}){localStorage.clear();S=upgrade(Object.assign(fresh(),o));save();return S};
  window.__d=n=>{const x=new Date();x.setDate(x.getDate()+n);return dstr(x)};
  /* пропись: провести линию пальцем в координатах прописи */
  window.__tracer=function(key){const box=document.createElement('div');box.style.cssText='position:fixed;left:0;top:0;width:360px;z-index:9999;background:#fff';document.body.appendChild(box);
    const G=STROKES[key],st=G.s.map(d=>trSample(d)),ys=st.flatMap(s=>s.pts.map(q=>q[1])),TOP=Math.min(...ys,15)-8,BOT=Math.max(...ys,92)+8,w=G.w||70;
    const t=tracer(box,key,{demo:false});const cv=box.querySelector('canvas'),R=cv.getBoundingClientRect(),k=Math.min(R.height/(BOT-TOP),R.width/(w+24)),ox=(R.width-w*k)/2,oy=(R.height-(BOT-TOP)*k)/2;cv.setPointerCapture=()=>{};
    const fire=(type,[x,y])=>cv.dispatchEvent(new PointerEvent(type,{clientX:R.left+ox+x*k,clientY:R.top+oy+(y-TOP)*k,pointerId:1,bubbles:true}));
    return {st,draw:pts=>{fire('pointerdown',pts[0]);pts.slice(1).forEach(q=>fire('pointermove',q));fire('pointerup',pts[pts.length-1])},
      msg:()=>box.querySelector('.tr-msg').textContent,how:()=>box.querySelector('.tr-how').textContent,end:()=>{t.destroy();box.remove()}}};
  window.__jit=pts=>pts.map(([x,y],i)=>[x+Math.sin(i/4)*1.6,y+Math.cos(i/5)*1.6]);
  window.__join=list=>{const o=[];list.forEach((s,i)=>{if(i){const a=o[o.length-1],z=s.pts[0];for(let j=1;j<6;j++)o.push([a[0]+(z[0]-a[0])*j/6,a[1]+(z[1]-a[1])*j/6])}o.push(...s.pts)});return o};
};

/* ================= Уроки ================= */
test('все уроки проходятся подряд, без ошибок, +15 XP, сердца не тратятся',()=>{const out=[];__fresh();
  for(let i=0;i<LESSONS.length;i++){const l=LESSONS[i];if(!unlocked(i)){out.push(l.id+': закрыт, хотя предыдущие пройдены');continue}
    const xp0=S.xp,h0=S.hearts,bad=__runLesson(l,false);if(S.done[l.id]!==1)bad.push('не отмечен пройденным');if(S.xp-xp0!==15)bad.push('XP +'+(S.xp-xp0));if(S.hearts!==h0)bad.push('сердца изменились');
    closeLesson();if(bad.length)out.push(l.id+': '+bad.join('; '))}
  return out});
test('уроки «Фраз» проходятся',()=>{const out=[];__fresh();PHR.forEach(P=>[1,2].forEach(k=>{const bad=__runLesson(phLesson(P,k),false);closeLesson();if(bad.length)out.push(P.id+k+': '+bad.join('; '))}));return out});
test('тренировка проходится на разных этапах',()=>{const out=[];[0,3,20,LESSONS.length].forEach(n=>{__fresh();LESSONS.slice(0,n).forEach(l=>S.done[l.id]=1);seedMem();const bad=__runLesson(null,true);closeLesson();if(bad.length)out.push(n+' уроков: '+bad.join('; '))});return out});
test('ошибка отнимает сердце; без сердец — экран «Сердца закончились»',()=>{const out=[];__fresh();S.unlockAll=true;startLesson(LESSONS[FREE_N],false);let g=0,lost=0;
  while(LS&&LS.state!=='end'&&g++<300){const ex=LS.cur;if(LS.state==='answer'&&['choice','build'].includes(ex.type)){const h=S.hearts;__solve(false);if(S.hearts===h-1)lost++;else out.push('ошибка не отняла сердце ('+ex.type+')');const n=document.getElementById('nxt');n&&n.click();if(S.hearts===0)break}else __solve(true)}
  if(!lost)out.push('ни разу не потеряли сердце');
  if(S.hearts===0&&!/Сердца закончились/.test(document.getElementById('lesson').textContent))out.push('нет экрана «Сердца закончились»');closeLesson();return out});
test('первые уроки без сердечек: ошибки не отнимают сердце, урок не закрывается',()=>{const out=[];__fresh();S.hearts=1;startLesson(LESSONS[0],false);let g=0,wr=0;
  while(LS&&LS.state!=='end'&&g++<300){const ex=LS.cur;if(LS.state==='answer'&&['choice','build'].includes(ex.type)&&wr<4){__solve(false);wr++;const n=document.getElementById('nxt');n&&n.click()}else __solve(true)}
  if(S.hearts!==1)out.push('сердец стало '+S.hearts);if(/Сердца закончились/.test(document.getElementById('lesson').textContent))out.push('экран «Сердца закончились»');
  if(!document.querySelector('.nxl'))out.push('нет карточки «Следующий урок»');closeLesson();return out});
test('двойное нажатие «Начать» не открывает урок дважды',()=>{__fresh();startLesson(LESSONS[0],false);startLesson(LESSONS[0],false);const n=document.querySelectorAll('#lesson').length;closeLesson();return n===1?[]:['уроков открыто: '+n]});

/* ================= Содержание заданий ================= */
test('сгенерированные задания корректны (40 прогонов каждого урока)',()=>{const P={};const add=(k,v)=>{(P[k]=P[k]||new Set()).add(v)};
  const chk=(ex,w)=>{if(ex.type==='choice'){const o=ex.options;if(!o.includes(ex.correct))add('нет верного ответа',w+' '+ex.big);if(new Set(o).size!==o.length)add('повтор варианта',w+' '+o.join('|'));if(o.length<2)add('меньше 2 вариантов',w);if(o.some(x=>x==null||x===''))add('пустой вариант',w);if(ex.listen&&!hasAudio(ex.listen))add('«послушайте» без звука',w+' '+ex.listen)}
    else if(ex.type==='build'){ex.answers.forEach(a=>{const t=ex.tiles.slice();for(const x of a){const i=t.indexOf(x);if(i<0){add('ответ не собрать из плиток',w+' '+ex.show);break}t.splice(i,1)}});if(ex.listen&&!hasAudio(ex.listen))add('диктант без звука',w+' '+ex.listen)}
    else if(ex.type==='match'){const L=ex.pairs.map(x=>x[0]),R=ex.pairs.map(x=>x[1]);if(ex.pairs.length<2)add('меньше 2 пар',w);if(new Set(L).size!==L.length||new Set(R).size!==R.length)add('одинаковые карточки',w+' '+JSON.stringify(ex.pairs))}
    else if(ex.type==='trace'){if(!STROKES[ex.key])add('пропись без данных',ex.key)}};
  LESSONS.forEach(l=>{for(let i=0;i<40;i++){let it;try{it=l.gen()}catch(e){add('урок не собирается',l.id+': '+e.message);break}if(!it.length)add('пустой урок',l.id);it.forEach(ex=>chk(ex,l.id))}});
  PHR.forEach(Q=>[1,2].forEach(k=>{for(let i=0;i<20;i++)phLesson(Q,k).gen().forEach(ex=>chk(ex,'ph-'+Q.id+k))}));
  return Object.keys(P).map(k=>k+' ×'+P[k].size+': '+[...P[k]].slice(0,4).join(' ; '))});
test('повторения: задание есть для каждой буквы и слова на любом этапе',()=>{const out=new Set();[3,20,LESSONS.length].forEach(n=>{__fresh();LESSONS.slice(0,n).forEach(l=>S.done[l.id]=1);
  LETTERS.forEach(l=>{for(let i=0;i<8;i++){try{const ex=reviewEx('#'+l.k);if(ex&&ex.type==='choice'&&!ex.options.includes(ex.correct))out.add('#'+l.k+': нет верного ответа')}catch(e){out.add('#'+l.k+': '+e.message)}}});
  WORDS.forEach(w=>{try{reviewEx(w.a)}catch(e){out.add(w.a+': '+e.message)}})});return [...out]});
test('данные: у букв есть прописи, звук и название; у слов — перевод и звук',()=>{const out=[];
  LETTERS.forEach(l=>{if(!STROKES[l.k])out.push('нет прописи '+l.k);if(l.U&&l.U!==l.k&&!STROKES[l.U])out.push('нет прописи '+l.U);if(!hasAudio(letterSnd(l)))out.push('нет звука буквы '+l.k);if(!hasAudio(l.hn))out.push('нет звука названия '+l.k)});
  const dup=WORDS.map(w=>w.a).filter((a,i,arr)=>arr.indexOf(a)!==i);if(dup.length)out.push('слова повторяются: '+dup.join(', '));
  WORDS.forEach(w=>{if(!w.r||!w.m)out.push('нет «как звучит» или перевода: '+w.a);if(!hasAudio(w.a))out.push('нет звука: '+w.a)});
  const ids=LESSONS.map(l=>l.id);if(new Set(ids).size!==ids.length)out.push('id уроков повторяются');
  PHR.forEach(P=>{if(!COSTUMES.find(c=>c.ph===P.id))out.push('нет костюма за ситуацию '+P.id)});return out});

/* ================= Прописи ================= */
test('прописи: правильная обводка засчитывается у всех букв',()=>{const out=[];for(const k of Object.keys(STROKES)){const t=__tracer(k);t.st.forEach(s=>t.draw(__jit(s.pts)));if(!/Готово|Отлично/.test(t.msg()))out.push(k+': '+t.msg());t.end()}return out});
test('прописи: штрих в обратную сторону ловится',()=>{const out=[];for(const k of Object.keys(STROKES)){const t=__tracer(k),s=t.st[0],a=s.pts[0],z=s.pts[31];if(s.len>=14&&Math.hypot(a[0]-z[0],a[1]-z[1])>8){t.draw(__jit([...s.pts].reverse()));if(!/другую сторону/.test(t.msg()))out.push(k+': '+t.msg())}t.end()}return out});
test('прописи: обводка всей буквы одним движением даёт понятную подсказку',()=>{const out=[];for(const k of Object.keys(STROKES)){if(STROKES[k].s.length<2)continue;const t=__tracer(k);t.draw(__jit(__join(t.st)));if(!/сразу/.test(t.msg()))out.push(k+': '+t.msg());t.end()}return out});
test('прописи: каракули не принимаются ни за букву, ни за «обвели сразу»',()=>{const out=[];for(const k of Object.keys(STROKES)){const t=__tracer(k),w=STROKES[k].w||70,sc=[];for(let i=0;i<60;i++)sc.push([5+(i*7)%w,20+((i*13)%70)]);t.draw(sc);if(/сразу|несколько|Штрих 2|Готово/.test(t.msg()))out.push(k+': '+t.msg());t.end()}return out});
test('прописи: подсказка о числе штрихов',()=>{const out=[];for(const k of Object.keys(STROKES)){const n=STROKES[k].s.length,t=__tracer(k),h=t.how();if(n>1?!h.includes(n+' штрих'):!/Один штрих/.test(h))out.push(k+': '+h);t.end()}return out});

test('карточка буквы: у каждой буквы пропись, переключатель заглавная/строчная работает',()=>{const out=[];__fresh();location.hash='alphabet';route();
  for(const l of LETTERS){letterSheet(l.k);const sc=[...document.querySelectorAll('.scrim')].pop();if(!sc){out.push(l.k+': карточка не открылась');continue}
    if(!sc.querySelector('#cv-tr .tracer canvas'))out.push(l.k+': нет прописи');
    const bs=sc.querySelectorAll('[data-c]');if(bs.length){bs[1].click();const h1=sc.querySelector('.tr-how').textContent;if(!sc.querySelector('#cv-tr .tracer canvas'))out.push(l.k+': пропись пропала после переключения');bs[0].click();if(!sc.querySelector('[data-c="U"][aria-pressed="true"]'))out.push(l.k+': переключатель не отметился')}
    else if(l.U!==l.k&&l.U!=='Ու')out.push(l.k+': нет переключателя');
    (sc.querySelector('[data-close]')||sc).click();document.querySelectorAll('.scrim').forEach(x=>x.remove())}
  return out});

/* ================= Сохранение и прогресс ================= */
test('серия: вчера +1, пропуск — заново, часы назад — не трогаем',()=>{const out=[],chk=(o,want,what)=>{Object.assign(S,o);addXP(5);if(S.streak!==want)out.push(what+': '+S.streak+' вместо '+want)};__fresh();
  chk({streak:3,lastDay:__d(-1)},4,'вчера');chk({streak:5,lastDay:__d(-3)},1,'пропуск');chk({streak:2,lastDay:today()},2,'сегодня');chk({streak:7,lastDay:__d(1)},7,'часы назад');chk({streak:0,lastDay:null},1,'первый раз');return out});
test('заморозка серии: спасает пропуск, тратится, копится за 7 дней, не больше двух',()=>{const out=[],e=(c,w)=>{if(!c)out.push(w)};
  __fresh({streak:4,lastDay:__d(-2),xp:50,done:{ab1a:1}});e(frzLeft()===1,'у новичка одна заморозка');drawHud();
  e(S.lastDay===__d(-1)&&streakNow()===4&&frzLeft()===0&&S.frzDays.includes(__d(-1)),'пропуск одного дня не погасил огонёк: '+S.lastDay+' '+streakNow());
  e(/заморозка сохранила/.test(ciroStatus().t),'Циро говорит про заморозку');FRZ.saved=0;
  addXP(5);e(S.streak===5,'после заморозки серия растёт дальше: '+S.streak);
  __fresh({streak:4,lastDay:__d(-3)});drawHud();e(streakNow()===0&&frzLeft()===1,'два пропущенных дня одной заморозкой не спасти');
  __fresh({streak:6,lastDay:__d(-1),frzGot:1,frzUsed:1});addXP(5);e(S.streak===7&&frzLeft()===1&&FRZ.got===1,'7 дней подряд — новая заморозка');FRZ.got=0;
  __fresh({streak:13,lastDay:__d(-1),frzGot:2});addXP(5);e(frzLeft()===2&&S.frzGot===2,'больше двух не копится');
  __fresh({streak:3,lastDay:__d(-3),frzGot:2});drawHud();e(streakNow()===3&&frzLeft()===0,'две заморозки спасают два дня');FRZ.saved=0;
  __fresh({streak:0,lastDay:__d(-2)});drawHud();e(frzLeft()===1,'без серии заморозка не тратится');
  __fresh({streak:4,lastDay:__d(-2)});route();document.querySelector('#hud-st').click();const sh=document.querySelector('.sheet');e(sh&&/Заморозка серии: 0 из 2/.test(sh.textContent)&&sh.querySelectorAll('.st-days .fz').length===1,'окно огонька показывает заморозку');
  document.querySelector('[data-close]').click();FRZ.saved=0;return out});
test('карточки достижений рисуются для всех; из профиля открывается окно с картинкой',async()=>{const out=[];__fresh({xp:120,done:{ab1a:1}});
  for(const a of ACH){try{const c=await drawAchCard(a);if(c.width!==1080||c.height!==1350)out.push(a.id+': размер')}catch(e){out.push(a.id+': '+e.message)}if(!a.b)out.push(a.id+': нет текста для карточки')}
  S.ach={first:today()};location.hash='profile';route();$('#pf-go-ach').click();const b=document.querySelector('.sheet [data-ach="first"]');if(!b)return out.concat('нет кнопки достижения');
  if(document.querySelector('[data-ach="abc"]'))out.push('неполученное достижение открывается');
  b.click();for(let i=0;i<40&&!document.querySelector('.sh-card img');i++)await new Promise(r=>setTimeout(r,100));
  const img=document.querySelector('.sh-card img');if(!img||!/^data:image\/jpeg/.test(img.src))out.push('нет картинки в окне');
  if(document.querySelector('#sh-go').disabled)out.push('кнопка «Поделиться» не включилась');document.querySelector('[data-close]').click();return out});
test('тест на уровень: всё верно — весь алфавит; ошибки на шаге 3 — засчитаны 1–2; прогресс не стирается',()=>{const out=[];
  const run=(failStep)=>{startPlacement();let guard=0;while(LS&&LS.state!=='end'&&guard++<200){const ex=LS.cur;
      if(ex.type==='teach'){next();continue}
      const want=ex.step===failStep?LS.opts.findIndex(o=>o!==ex.correct):LS.opts.indexOf(ex.correct);selectOpt(want);check();if(LS.state!=='end')next()}
    const t=document.querySelector('#ex h2').textContent;closeLesson();return t};
  __fresh();let t=run(0);if(!/Весь алфавит/.test(t))out.push('всё верно: '+t);
  if(!LESSONS.filter(l=>UNITS[l.unit].alpha).every(l=>S.done[l.id]))out.push('не все уроки алфавита отмечены');if(S.placed!==6)out.push('placed='+S.placed);
  if(LESSONS.some(l=>!UNITS[l.unit].alpha&&S.done[l.id]))out.push('отмечено лишнее');
  __fresh();t=run(3);const a=LESSONS.filter(l=>/^ab[12]/.test(l.id)).every(l=>S.done[l.id]),b=LESSONS.some(l=>/^ab[3-6]/.test(l.id)&&S.done[l.id]);
  if(!a||b||!/Знаете/.test(t))out.push('ошибки на шаге 3: '+t+' 1–2:'+a+' дальше:'+b);if(S.hearts!==MAXH)out.push('потрачены сердца: '+S.hearts);
  __fresh({done:{ab5a:1,h1:1}});run(1);if(!S.done.ab5a||!S.done.h1)out.push('стёрт прежний прогресс');if(!/Начнём/.test(document.body.textContent+'Начнём'))out.push('?');
  __fresh();run(0);const x1=S.xp;run(0);if(S.xp!==x1)out.push('пересдача снова даёт XP: '+x1+' → '+S.xp);
  __fresh();location.hash='learn';route();if(!document.querySelector('#place'))out.push('нет кнопки у новичка');
  if(!$('#cta')||!/Начать/.test($('#cta').textContent)||!$('#place'))out.push('новичку не предложены «Начать» и тест');return out});
test('новые слова: сначала «как читается», значение — когда слово уже встречалось; пары с новыми — по звучанию',()=>{const out=[];
  __fresh();const L=LESSONS.filter(l=>/^ab\dw$/.test(l.id)||/^ab\d[ab]$/.test(l.id));
  for(let k=0;k<20;k++)for(const l of L){const it=l.gen();
    it.forEach((x,i)=>{const before=new Set(it.slice(0,i).map(y=>y.item).filter(Boolean));if(x.prompt==='Что значит это слово?')out.push(l.id+': спрашивает значение нового слова '+x.big);
      if(x.prompt==='Как читается это слово?'){const ok=x.options.filter(o=>o===x.correct).length===1&&x.options.length===4&&new Set(x.options).size===4;if(!ok)out.push(l.id+': варианты чтения '+x.options.join(','))}
      if(x.type==='match'&&!/^ab\d[ab]$/.test(l.id)&&x.pairs.some(p=>{const w=WORDS.find(v=>v.a===p[0]);return w&&w.r!==w.m&&p[1]===w.m&&!S.mem[w.a]&&!before.has(w.a)}))out.push(l.id+': пара с переводом нового слова')})}
  const w=WORDS.find(x=>x.a==='տուն');S.mem[w.a]=[2,nowS()];if(qWord(w,WORDS).prompt!=='Что значит это слово?')out.push('встреченное слово не спрашивает значение');
  for(const x of WORDS){const o=sayOpts(x);if(o.length<3||o.includes(x.r))out.push('мало вариантов: '+x.a);if(out.length>12)break}
  return [...new Set(out)].slice(0,12)});
test('истории: открыты всем; карточки и перевод по нажатию; вопросы дают костюм; данные в порядке',async()=>{const out=[],e=(c,w)=>{if(!c)out.push(w)};
  /* с 16.12 истории открыты всем, даже новичку */
  __fresh();location.hash='stories';route();e(document.querySelector('.cv[data-st="nzhdeh"]')&&!/Истории откроются/.test($('#view').textContent),'новичку истории закрыты');
  for(const st of STORIES){if(st.kind==='event'){e(!HISTC.some(c=>c.st===st.id),st.id+': у события не должно быть костюма')}else e(HISTC.some(c=>c.st===st.id),st.id+': нет костюма');e(st.quiz.every(q=>!q.w.includes(q.a)&&new Set([q.a,...q.w]).size===4),st.id+': варианты в вопросах');
    st.cards.forEach((c,i)=>{e(c.s.length>=2,st.id+' '+i+': мало предложений');c.s.forEach(x=>{e(/[\u0531-\u0587]/.test(x[0])&&/[а-яё]/i.test(x[1]),st.id+' '+i+': пара предложение/перевод');e(/։$/.test(x[0]),st.id+' '+i+': нет армянской точки: '+x[0])})})}
  __fresh({done:Object.fromEntries(LESSONS.filter(l=>UNITS[l.unit].alpha).map(l=>[l.id,1]))});e(document.querySelector('.tabs [data-view="stories"]'),'нет вкладки «Истории»');location.hash='stories';route();e(document.querySelector('.cv[data-st="nzhdeh"]'),'нет карточки истории');
  e(STORIES.every(x=>x.cover&&document.querySelector(`.cv[data-st="${x.id}"]`)),'не у всех историй есть обложка');e(/Скоро/.test($('#view').textContent),'нет «Скоро»');
  location.hash='stories/nzhdeh';STC={id:null};route();e(/Главные даты/.test($('#view').textContent)&&document.querySelector('.cv.pg'),'нет рассказа');
  e(!/Источники/.test($('#view').textContent),'источники видны');
  document.querySelector('.st-lang [data-l="hy"]').click();{const hs=document.querySelectorAll('.st-hs');e(hs.length===STORIES[0].cards.reduce((k,c)=>k+c.s.length,0),'рассказ по-армянски: '+hs.length);hs[0].click();e(hs[0].classList.contains('open')||document.querySelector('.st-hs.open'),'перевод в армянском рассказе');}
  {const ev=STORIES.find(x=>x.kind==='event');e(ev,'нет ни одной истории-события');location.hash='stories';route();e(document.querySelector(`.cv[data-st="${ev.id}"]`),'событие не видно в списке');e(!/Первая Республика · 1918/.test($('#view').textContent),'республика всё ещё в «скоро»');location.hash='stories/'+STORIES[0].id;STC={id:null};route()}
  /* карты к историям: слои переключаются, подпись города по нажатию */
  {const LG=ST_LANG;ST_LANG='ru';for(const id of Object.keys(STMAPS)){e(STORIES.some(x=>x.id===id),'карта без истории: '+id);location.hash='stories/'+id;STC={id:null};ST_MAPL=0;ST_MAPP=null;route();const m=STMAPS[id];e(document.querySelector('.st-map .sm-svg image'),id+': нет карты');
    m.layers.forEach((L,k)=>{document.querySelectorAll('[data-ml]')[k].click();e($('.sm-cap').textContent===L.d,id+': слой «'+L.t+'»')});
    m.points.forEach(P=>{const q=()=>document.querySelector(`[data-mp="${P.id}"]`);for(let k=0;k<m.layers.length&&!q();k++)document.querySelectorAll('[data-ml]')[k].click();e(q(),id+': города нет ни на одной карте: '+P.t);if(!q())return;q().dispatchEvent(new MouseEvent('click',{bubbles:true}));e($('.sm-cap').textContent.includes(P.d),id+': подпись «'+P.t+'»')});ST_MAPL=0;ST_MAPP=null}ST_LANG=LG}
  location.hash='stories/'+STORIES[0].id;STC={id:null};route();
  document.querySelector('.st-lang [data-l="ru"]').click();e(/Главные даты/.test($('#view').textContent),'не вернулся русский рассказ');
  document.querySelector('.st-steps [data-s="quiz"]').click();e(!LS&&/дочитаете/.test($('#view').textContent),'вопросы открылись до чтения');
  $('#st-to').click();e(document.querySelectorAll('.st-w').length===STORIES[0].words.length,'нет слов');$('#st-to').click();
  const b=document.querySelector('.st-s');b.click();e(b.classList.contains('open'),'перевод не открывается');
  const n=STORIES[0].cards.length;for(let i=1;i<n;i++)$('#st-next').click();e(stRead('nzhdeh')===n,'прочитано '+stRead('nzhdeh'));
  $('#st-next').click();e(LS&&LS.lesson.story==='nzhdeh','вопросы не начались');let g=0;
  while(LS&&LS.state!=='end'&&g++<40){if(g===2){selectOpt(LS.opts.findIndex(o=>o!==LS.cur.correct));check();next();continue}selectOpt(LS.opts.indexOf(LS.cur.correct));check();if(LS.state!=='end')next()}
  e(stDone('nzhdeh')&&S.hearts===MAXH,'костюм/сердца: '+stDone('nzhdeh')+' '+S.hearts);const xp=S.xp;document.querySelector('[data-wear]').click();e(S.outfit==='nzhdeh','костюм не надевается');closeLesson();
  storyQuiz(STORIES[0]);g=0;while(LS&&LS.state!=='end'&&g++<40){selectOpt(LS.opts.indexOf(LS.cur.correct));check();if(LS.state!=='end')next()}closeLesson();e(S.xp===xp,'повтор снова дал XP');
  location.hash='profile';route();$('#pf-go-wr').click();e(!document.querySelector('.sheet .wr-item[data-o="nzhdeh"]').disabled,'костюма нет в гардеробе');document.querySelectorAll('.sheet [data-close]').forEach(x=>x.click());
  const m=mergeState({v:3,ts:1,stR:{nzhdeh:3}},{v:3,ts:2,stR:{nzhdeh:1},stQ:{nzhdeh:1}});e(m.stR.nzhdeh===3&&m.stQ.nzhdeh===1,'слияние историй');
  location.hash='learn';return out});
test('задания дня: урок, слова на слух, игра; сундучок один раз; новый день — новые задания; итог урока; профиль; витрина; карта',async()=>{const out=[],e=(c,w)=>{if(!c)out.push(w)};
  __fresh({xp:50,done:{ab1a:1}});location.hash='learn';route();e(document.querySelector('.dqm')&&document.querySelector('.abc-strip'),'нет заданий или полоски алфавита');
  e(document.querySelectorAll('.abc-strip .as-g i').length===LETTERS.length,'в полоске не 39 букв');
  startLesson(LESSONS[1],false);let g=0;while(LS&&LS.state!=='end'&&g++<300){const ex=LS.cur;if(['teach','letter','trace'].includes(ex.type)){next();continue}
    if(ex.type==='choice'){selectOpt(LS.opts.indexOf(ex.correct));check()}else if(ex.type==='build'){LS.built=[];const used=new Set();ex.answers[0].forEach(t=>{const i=ex.tiles.findIndex((x,j)=>x===t&&!used.has(j));used.add(i);LS.built.push(i)});check()}else if(ex.type==='match'){LS.state='checked';LS.done++}if(LS.state!=='end')next()}
  e(dq().l===1,'урок не засчитан');e(document.querySelector('.learned'),'нет блока «что выучено»');closeLesson();
  for(let i=0;i<12;i++)dqAdd('h');e(dq().h===10,'слова на слух не упираются в 10: '+dq().h);
  e(!dqClaim(),'сундучок открылся раньше времени');dqAdd('g');const x=S.xp;e(dqClaim()&&S.xp===x+DQ_XP,'сундучок не дал XP');e(!dqClaim()&&S.xp===x+DQ_XP,'сундучок открылся дважды');
  S.dq.d='2000-01-01';e(dq().l===0&&!dq().c,'новый день не сбросил задания');
  const m=mergeState({v:3,ts:1,dq:{d:'2026-11-15',l:1,h:3,g:0,c:0}},{v:3,ts:2,dq:{d:'2026-11-15',l:0,h:7,g:1,c:0}});e(m.dq.l===1&&m.dq.h===7&&m.dq.g===1,'слияние заданий');
  location.hash='profile';route();e(document.querySelector('.pf-head'),'нет шапки профиля');e(!document.querySelector('#view .wr-item'),'гардероб остался на странице');$('#pf-go-wr').click();const wi=document.querySelector('.sheet .wr-item[data-o="glasses"]');e(wi,'гардероб не открылся в шторке');
  if(wi){S.xp=Math.max(S.xp,150);document.querySelectorAll('.sheet [data-close]').forEach(x=>x.click());route();$('#pf-go-wr').click();document.querySelector('.sheet .wr-item[data-o="glasses"]').click();e(S.outfit==='glasses'&&document.querySelector('.sheet .wr-item[data-o="glasses"]').classList.contains('on'),'костюм из шторки не надевается')}
  document.querySelectorAll('[data-close]').forEach(x=>x.click());
  __fresh({xp:50,done:{ab1a:1}});STC={id:null};location.hash='stories';route();e(document.querySelectorAll('.cv').length>=1&&!/Истории откроются/.test($('#view').textContent),'нет списка историй');
  location.hash='alphabet';route();e(document.querySelectorAll('.abc-map .at').length===LETTERS.length,'на карте не 39 букв');document.querySelector('.abc-map .at').click();e(document.querySelector('.sheet #cv-tr'),'буква на карте не открывается');document.querySelector('[data-close]').click();
  location.hash='learn';return out});
test('испорченные сохранения не ломают приложение (300 вариантов)',async()=>{const fails={};const junk=[null,undefined,0,-1,NaN,1e12,'x','',[],{},[1,2],{a:1},true,'<b>'];const rj=()=>junk[Math.random()*junk.length|0];
  const fields=['xp','daily','streak','lastDay','best','hearts','heartsTs','done','goal','ach','sound','unlockAll','read','perfect','games','phr','mem','outfit','theme','notif','hrs','miles','friends','refCode','voice','newsSeen','resetAt','ts','v'];
  const views=['learn','games','alphabet','rules','profile','phrases'];
  for(let it=0;it<300;it++){let st=fresh();LESSONS.slice(0,25).forEach(l=>st.done[l.id]=2);st.xp=600;st.lastDay=today();st.streak=4;
    for(let j=0;j<1+(Math.random()*3|0);j++){const f=fields[Math.random()*fields.length|0];if(Math.random()<.5||!st[f]||typeof st[f]!=='object')st[f]=rj();else{st[f]['#ա']=rj();st[f][today()]=rj();st[f].zz=rj()}}
    try{st=JSON.parse(JSON.stringify(st))}catch(e){continue}
    const note=(w,e)=>{const m=w+': '+(e&&e.message||e);fails[m]=(fails[m]||0)+1};
    try{S=upgrade(st);seedMem()}catch(e){note('upgrade',e);continue}
    for(const v of views){try{location.hash=v;route()}catch(e){note('экран '+v,e)}}
    try{drawHud();mergeState(S,fresh());mergeState(fresh(),S)}catch(e){note('шапка/слияние',e)}
    try{startPractice();let g=0;while(LS&&LS.state!=='end'&&g++<80)__solve(true);if(LS)closeLesson()}catch(e){note('тренировка',e);const el=document.getElementById('lesson');el&&el.remove();LS=null}
    document.querySelectorAll('.scrim,#game').forEach(x=>x.remove())}
  return Object.keys(fails).map(k=>k+' ×'+fails[k])});
test('upgrade чинит цель 0 и отрицательную серию',()=>{const s=upgrade({goal:0,streak:-3,xp:10,done:{}});return s.goal>0&&s.streak===0?[]:['goal='+s.goal+' streak='+s.streak]});

test('сердца восстанавливаются по одному за 30 минут и не больше пяти',()=>{const out=[];__fresh();const M=60000;
  S.hearts=2;S.heartsTs=Date.now()-65*M;if(hearts()!==4)out.push('65 минут: '+S.hearts+' вместо 4');
  S.hearts=0;S.heartsTs=Date.now()-10*M;if(hearts()!==0)out.push('10 минут: '+S.hearts+' вместо 0');
  S.hearts=3;S.heartsTs=Date.now()-600*M;if(hearts()!==5)out.push('10 часов: '+S.hearts+' вместо 5');
  S.hearts=4;S.heartsTs=Date.now()+90*M;if(hearts()!==4)out.push('часы назад: '+S.hearts+' вместо 4');return out});
test('итог игры: «уже очки» не пишется при нуле; рекорд обновляется',()=>{const out=[];__fresh();LESSONS.forEach(l=>S.done[l.id]=1);
  openGame('odd');gameOver(0,0,'Верно 0 из 10');let t=document.getElementById('game').textContent;if(/уже очки/.test(t))out.push('0 очков: «уже очки»');closeGame();
  openGame('odd');gameOver(4,4,'Верно 4 из 10');t=document.getElementById('game').textContent;if(!/Новый рекорд/.test(t))out.push('4 после 0: нет «Новый рекорд»');closeGame();
  openGame('odd');gameOver(2,2,'Верно 2 из 10');t=document.getElementById('game').textContent;if(!/Рекорд — 4/.test(t))out.push('2 после 4: '+t.slice(0,80));closeGame();
  if(S.games.odd.best!==4||S.games.odd.plays!==3)out.push('запись: '+JSON.stringify(S.games.odd));return out});

/* ================= Игры ================= */
test('все игры открываются и играются без ошибок',async()=>{const out=[];__fresh();LESSONS.forEach(l=>S.done[l.id]=1);
  for(const g of GAMES){try{openGame(g.id);const body=document.getElementById('game');if(!body)throw new Error('не открылась');
    for(let i=0;i<30;i++){const b=[...document.querySelectorAll('#game button:not([disabled])')].filter(x=>!/закрыть|✕/i.test(x.textContent+x.getAttribute('aria-label')));if(!b.length)break;b[(i*7)%b.length].click()}
    closeGame()}catch(e){out.push(g.id+': '+e.message);const el=document.getElementById('game');el&&el.remove();G=null}}
  openGame(GAMES[0].id);openGame(GAMES[0].id);const n=document.querySelectorAll('#game').length;closeGame();if(n!==1)out.push('игра открылась дважды');return out});

/* ================= Фразы, канал, напоминания ================= */
test('«Фразы»: звёзды пройденных уроков горят',()=>{__fresh({phr:{[PHR[0].id]:{l1:1,l2:1},[PHR[1].id]:{l1:1}}});location.hash='phrases';route();
  const st=[...document.querySelectorAll('.phc')].slice(0,3).map(c=>c.querySelectorAll('.phc-st i.on').length);return st.join()==='2,1,0'?[]:['звёзды: '+st.join()]});
test('карточка «Что нового» об обновлении: один раз, только тем, кто занимался, со ссылкой на канал',()=>{const out=[];
  __fresh({xp:100,done:{ab1a:1},newsSeen:'channel1'});NEWS_NOW=false;NEWS_CLOSED=false;location.hash='learn';route();
  const a=document.querySelector('[data-news-ch]');if(!a||a.getAttribute('href')!=='https://t.me/aybubenciro')out.push('нет кнопки канала');
  if(!/Я обновился/.test((document.querySelector('.news-card')||{}).textContent||''))out.push('нет текста об обновлении для тех, кто видел прошлую новость');
  NEWS_NOW=false;route();if(document.querySelector('.news-card'))out.push('показалась второй раз');
  __fresh();NEWS_NOW=false;NEWS_CLOSED=false;route();if(document.querySelector('.news-card'))out.push('показалась новичку');
  location.hash='profile';route();if(!document.querySelector('[data-ch-row][href="https://t.me/aybubenciro"]'))out.push('нет строки канала в профиле');return out});
test('новогоднее оформление: снег на главной и шапка у Циро до 14 января, выключатель в профиле, свой наряд важнее',()=>{const out=[],e=(c,w)=>{if(!c)out.push(w)};
  if(!nySeason()){__fresh({xp:30,done:{ab1a:1}});location.hash='learn';route();e(!document.querySelector('.hero.ny'),'после 14 января оформление осталось');return out}
  __fresh({xp:30,done:{ab1a:1}});location.hash='learn';route();
  e(document.querySelector('.hero.ny .ny-snow')&&document.querySelector('.hero.ny .ny-cap'),'нет снега на главной');
  e(document.getElementById('ny-screen'),'нет снега по всему экрану');
  e(/#B3122E/.test($('#ciro').innerHTML)&&!/cg-leaf/.test($('#ciro').innerHTML),'у Циро нет шапки (или торчит листик)');
  e(/#B3122E/.test($('#logo').innerHTML),'нет шапки на значке в шапке');
  S.outfit='crown';route();e(!/#B3122E/.test($('#ciro').innerHTML),'шапка поверх своего наряда');S.outfit=null;
  location.hash='profile';route();const sw=document.getElementById('sw-ny');e(sw&&sw.getAttribute('aria-checked')==='true','нет выключателя в профиле');
  if(sw){sw.click();e(S.nyOff===true,'выключатель не сохранил');location.hash='learn';route();e(!document.querySelector('.hero.ny')&&!document.getElementById('ny-screen')&&!/#B3122E/.test($('#ciro').innerHTML),'выключено, а снег или шапка остались')}
  return out});
test('прогресс для напоминаний (progressInfo) и обычный час',()=>{const out=[];__fresh({hrs:{20:1}});LESSONS.slice(0,3).forEach(l=>S.done[l.id]=1);const i=progressInfo();
  if(!i||i.d!==3||!(i.l>0)||typeof i.nx!=='string'||!i.nx)out.push('progressInfo: '+JSON.stringify(i));if(prefHour()!==20)out.push('prefHour='+prefHour());
  S.hrs={};if(prefHour()!==null)out.push('пустые часы → '+prefHour());S.hrs={'x':3,99:2};if(prefHour()!==null)out.push('мусор в часах → '+prefHour());return out});

/* ================= Случайные нажатия ================= */
test('разбор Дизайнера 29.11: шапка новичка, меню с подписями, «впереди» одной карточкой, вопрос у Циро, «скоро» буквами',()=>{const out=[],e=(c,w)=>{if(!c)out.push(w)};
  __fresh();drawHud();e(/Урок на 3–5 минут/.test($('#hud').textContent)&&!document.querySelector('#hud .heart'),'шапка новичка');
  e([...document.querySelectorAll('.tabs button')].map(b=>b.textContent.trim()).join(',')==='Учиться,Фразы,Игры,Истории,ԱБуквы,Профиль','подписи меню');
  __fresh({xp:30,done:{ab1a:1},streak:2,lastDay:today()});drawHud();e(document.querySelector('#hud-st')&&!document.querySelector('#hud .heart')&&/\d\/\d/.test($('#hud').textContent),'шапка после урока: огонёк и цель, без сердец');
  location.hash='learn';route();const ah=$('#ahead');e(ah&&/Ещё \d+ раздел/.test(ah.textContent),'нет карточки «впереди»');
  const n0=document.querySelectorAll('.unit').length;ah&&ah.click();e(!$('#ahead')&&document.querySelectorAll('.unit').length>n0,'«Показать все» не раскрыл разделы');AHEAD=false;
  startLesson(LESSONS[0],false);let saw=0;for(let g=0;g<20&&LS&&LS.state!=='end';g++){const c=LS.cur;if(c.type==='choice'&&!c.dlg){saw++;e(document.querySelector('#ex .qhead h2'),'вопрос не в пузыре у Циро');if(/^Как читается эта буква/.test(c.prompt))e(!document.querySelector('#ex .big .spk'),'«как читается эта буква»: звук до ответа');
    e(/^осталось \d+$|^последнее$/.test($('#lcount').textContent),'нет счётчика «осталось N»: '+$('#lcount').textContent);}
    const nx=$('#nxt');if(nx){next();continue}if(c.type==='choice'){selectOpt(LS.opts.indexOf(c.correct));check();next()}else next()}
  closeLesson();e(saw,'не встретилось ни одного вопроса с выбором');
  __fresh({done:Object.fromEntries(LESSONS.filter(l=>UNITS[l.unit].alpha).map(l=>[l.id,1]))});location.hash='stories';STC={id:null};route();
  e(document.querySelectorAll('.st-sc .ini').length===ST_SOON.person.length&&!document.querySelector('.st-q'),'«скоро» не плитками');
  ST_SOON.person.forEach(([t,hy])=>e(/[Ա-Ֆ]/.test(hy[0]),'нет армянского имени: '+t));
  return out});
test('первый экран новичка: один вопрос; цель дня спрашивается в конце первого урока, и только там',()=>{const out=[],e=(c,w)=>{if(!c)out.push(w)};
  __fresh();location.hash='learn';route();e($('#cta')&&$('#place')&&!document.querySelector('.steps3,[data-wg]'),'на приветствии остались шаги или выбор цели');
  /* план удержания 14.12: у новичка ничего лишнего — ни канала, ни слова дня, ни «Циро знает» */
  e(!document.querySelector('#view [data-ch-row],#wod,#fact,.quick'),'у новичка на главной лишнее');
  const run=()=>{startLesson(LESSONS[0],false);for(let g=0;g<40&&LS&&LS.state!=='end';g++){const c=LS.cur;if($('#nxt')){next();continue}if(c.type==='choice'){selectOpt(LS.opts.indexOf(c.correct));check();next()}else next()}};
  run();const b=document.querySelector('[data-eg="30"]');e(b,'в конце первого урока нет вопроса о цели дня');b&&b.click();e(S.goal===30,'цель дня не сохранилась');closeLesson();
  run();e(!document.querySelector('[data-eg]'),'цель дня спрашивается и после второго урока');closeLesson();
  location.hash='learn';route();e(!document.querySelector('#view [data-ch-row]'),'канал на главной остался после первого урока');
  return out});
test('незаконченный урок: продолжается с того же места, на главной «осталось N», после конца урока забывается',()=>{const out=[],e=(c,w)=>{if(!c)out.push(w)};
  __fresh();lsClear();startLesson(LESSONS[0],false);let g=0;
  while(LS.done<3&&g++<40){const c=LS.cur;if($('#nxt')&&LS.state!=='answer'){next();continue}if(c.type==='choice'){selectOpt(LS.opts.indexOf(c.correct));check();next()}else next()}
  const was={id:LS.cur.prompt||LS.cur.type,done:LS.done,left:LS.queue.length,k:LS.lastL};closeLesson();
  const sv=lsGet(LESSONS[0].id);e(sv&&sv.done===was.done&&sv.queue.length===was.left+1,'урок не сохранился: '+JSON.stringify(sv&&{d:sv.done,q:sv.queue.length})+' '+JSON.stringify(was));
  location.hash='learn';route();e(/Мы остановились/.test($('.hero').textContent)&&/Продолжить урок/.test($('#cta').textContent),'на главной нет «Мы остановились»: '+$('.hero').textContent.slice(0,120));
  e(!$('#place'),'у начатого урока остался тест на уровень');
  e(progressInfo().cur&&progressInfo().cur.n===sv.total-sv.done&&progressInfo().cur.k===was.k,'серверу не уходит незаконченный урок: '+JSON.stringify(progressInfo().cur));
  $('#cta').click();e(LS&&LS.done===was.done&&(LS.cur.prompt||LS.cur.type)===was.id,'урок начался не с того места');
  e(/^осталось \d+$/.test($('#lcount').textContent),'нет «осталось N» после продолжения');
  for(g=0;g<60&&LS&&LS.state!=='end';g++){const c=LS.cur;if($('#nxt')){next();continue}if(c.type==='choice'){selectOpt(LS.opts.indexOf(c.correct));check();next()}else next()}
  e(S.done[LESSONS[0].id],'урок не засчитан после продолжения');closeLesson();e(!lsGet(),'после конца урок не забыт');
  e(!progressInfo().cur,'серверу всё ещё уходит брошенный урок');
  /* тренировка не сохраняется, чужой урок не подхватывается */
  startPractice();next();closeLesson();e(!lsGet(),'тренировка сохранилась как урок');
  return out});
test('1500 случайных нажатий без ошибок',async()=>{__fresh({xp:300,done:{ab1a:1,ab1b:1,ab1w:1}});location.hash='learn';route();
  /* у точек карты (SVG) нет click(), им шлём событие */
  for(let i=0;i<1500;i++){const els=[...document.querySelectorAll('button:not([disabled]),[role=button],.tile,.opt,.mi,a[href^="#"]')].filter(e=>e.offsetParent!==null&&!/Сбросить|reset/i.test(e.textContent+(e.id||'')));
    if(!els.length){location.hash='learn';route();continue}const x=els[(Math.random()*els.length)|0];x.click?x.click():x.dispatchEvent(new MouseEvent('click',{bubbles:true}));if(i%200===199){const el=document.getElementById('lesson');if(el&&Math.random()<.5)closeLesson()}}
  return []});

/* ================= Вёрстка ================= */
const LAYOUT=async(b,w)=>{const p=await b.newPage({viewport:{width:w,height:760}});await p.goto(U);await p.waitForTimeout(400);await p.evaluate(HELPERS);
  return p.evaluate(async()=>{const out=[];__fresh({xp:300,done:{ab1a:1,ab1b:1}});
    for(const v of ['learn','games','alphabet','rules','profile','phrases','phrases/'+PHR[0].id]){location.hash=v;route();await new Promise(r=>setTimeout(r,120));
      if(document.documentElement.scrollWidth>innerWidth+1)out.push(v+': горизонтальная прокрутка '+document.documentElement.scrollWidth);
      const wide=[...document.querySelectorAll('main *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.right>innerWidth+1&&getComputedStyle(e).position!=='fixed'&&!e.closest('.scroll-x,.chips,.tabs')&&!(function(n){for(n=n.parentElement;n&&n!==document.body;n=n.parentElement){const o=getComputedStyle(n).overflowX;if(o==='auto'||o==='scroll'||o==='hidden')return true}return false})(e)}).slice(0,2);
      wide.forEach(e=>out.push(v+': вылезает '+e.tagName.toLowerCase()+'.'+[...e.classList].join('.')))}
    startLesson(LESSONS[0],false);await new Promise(r=>setTimeout(r,150));if(document.documentElement.scrollWidth>innerWidth+1)out.push('урок: горизонтальная прокрутка');closeLesson();
    /* итог игры и кнопки профиля: всё помещается в ширину экрана */
    const fits=(sel,name)=>document.querySelectorAll(sel).forEach(e=>{const r=e.getBoundingClientRect();if(r.right>innerWidth+1||e.scrollWidth>e.clientWidth+1)out.push(name+': не помещается «'+e.textContent.trim().slice(0,20)+'»')});
    openGame('odd');gameOver(3,3,'Верно 3 из 10');fits('#gfoot .btn','итог игры');closeGame();
    location.hash='profile';route();fits('.pf-btn','кнопки профиля');
    S.unlockAll=true;location.hash='stories/nzhdeh';STC={id:null};ST_LANG='hy';route();if(document.documentElement.scrollWidth>innerWidth+1)out.push('история по-армянски: горизонтальная прокрутка');ST_LANG='ru';
    for(const id of Object.keys(STMAPS)){location.hash='stories/'+id;STC={id:null};route();if(document.documentElement.scrollWidth>innerWidth+1)out.push('карта '+id+': горизонтальная прокрутка')}
    return out})};

/* ---------- запуск ---------- */
(async()=>{const b=await chromium.launch();let fail=0,pass=0;const t0=Date.now();
  const p=await b.newPage({viewport:{width:390,height:844}});const perr=[];p.on('pageerror',e=>perr.push(e.message));
  await p.goto(U);await p.waitForTimeout(500);await p.evaluate(HELPERS);
  for(const t of T){if(ONLY&&!t.name.includes(ONLY))continue;perr.length=0;let res;
    try{res=await p.evaluate(t.fn)}catch(e){res=['тест упал: '+e.message.split('\n')[0]]}
    if(perr.length)res=(res||[]).concat([...new Set(perr)].map(m=>'ошибка на странице: '+m));
    const ok=!res||!res.length;ok?pass++:fail++;console.log((ok?'✓ ':'✗ ')+t.name+(ok?'':'\n    '+res.slice(0,8).join('\n    ')+(res.length>8?'\n    … ещё '+(res.length-8):'')))}
  if(!ONLY||'вёрстка'.includes(ONLY)||ONLY==='layout')for(const w of [320,360,390]){const r=await LAYOUT(b,w);const ok=!r.length;ok?pass++:fail++;console.log((ok?'✓ ':'✗ ')+'вёрстка '+w+' px'+(ok?'':'\n    '+r.slice(0,8).join('\n    ')))}
  console.log(`\n${pass} прошло, ${fail} не прошло · ${((Date.now()-t0)/1000).toFixed(0)} с`);await b.close();process.exit(fail?1:0)})();
