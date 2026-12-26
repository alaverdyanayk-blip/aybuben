/* Друзья, «Что нового», напоминания. */
const TGW=(window.Telegram&&Telegram.WebApp&&Telegram.WebApp.initData)?Telegram.WebApp:null;
const BOT='aybubenHAY_bot';
function streakMile(){const n=streakNow();S.miles=S.miles||{};if(!MILES[n]||S.miles[n])return '';S.miles[n]=today();
  return `<div class="unlock mile"><b>🔥 ${n} ${plural(n,'день','дня','дней')} подряд!</b><p style="margin:0">${MILES[n]}</p></div>`}
function api(path,data){return window.__api?window.__api(path,data||{}):Promise.reject(new Error('offline'))}
/* приглашения */
function refMe(){return api('/r/me').then(j=>{if(!j||!j.code)return;const before=S.friends||0;S.refCode=j.code;
  if(j.friends>before){S.friends=j.friends;save();const got=REFC.filter(c=>c.n>before&&c.n<=j.friends);if(got.length)friendSheet(got[got.length-1]);else if(location.hash.slice(1)==='profile')renderProfile()}else save()}).catch(()=>{})}
function refClaim(){api('/r/claim',{code:S.refBy}).then(j=>{if(j&&(j.ok||j.reason)){S.refClaimed=1;save()}}).catch(()=>{})}
function friendSheet(c){const s=sheet(`<div class="end" style="padding:0">${mascot('cheer','m-jump',c.id)}<h2>Друг прошёл первый урок!</h2><div class="bubble">Циро получил костюм <b>«${esc(c.t)}»</b>. ${esc(c.d)}.</div><div class="btns two" style="width:100%"><button class="btn" data-wear2="${c.id}">Надеть</button><button class="btn plain" data-close>Потом</button></div></div>`);
  s.el.querySelector('[data-wear2]').onclick=()=>{S.outfit=c.id;save();s.close();route()};confetti()}
function inviteLink(){return `https://t.me/${BOT}?startapp=r${S.refCode}`}
const INV_TEXT='Учу читать по-армянски с абрикосом Циро. Присоединяйся — тебе сразу костюм для Циро!';
/* Без кода (нет связи с сервером) зовём просто в бота — друг не засчитается, но ссылка рабочая. */
function invite(btn,text=INV_TEXT){const go=()=>{
   const link=S.refCode?inviteLink():`https://t.me/${BOT}`;
   if(TGW&&TGW.openTelegramLink)TGW.openTelegramLink('https://t.me/share/url?url='+encodeURIComponent(link)+'&text='+encodeURIComponent(text));
   else if(navigator.share)navigator.share({text,url:link}).catch(()=>{});
   else{try{navigator.clipboard.writeText(text+' '+link).then(()=>{if(btn)btn.textContent='Ссылка скопирована'}).catch(()=>{})}catch(e){}}};
  S.refCode?go():refMe().then(go)}
function nextTier(){return REFC.find(c=>c.n>(S.friends||0))}
function inviteBox(){const f=S.friends||0,nt=nextTier();
  return `<div class="box invite"><h3>Пригласить родственника или друга</h3><div class="ciro-say">${mascot('wink','m-idle','family')}<div class="bubble"><p>Кто в вашей семье тоже не умеет читать по-армянски? Только честно. Когда друг пройдёт первый урок, Циро получит костюм, а друг — свой сразу.</p></div></div>
   <p class="note">${f?`Пришло друзей: <b>${f}</b>. `:''}${nt?`До костюма «${esc(nt.t)}»: ${nt.n-f} ${plural(nt.n-f,'друг','друга','друзей')}.`:'Все костюмы за друзей собраны!'}</p>
   <button class="btn" data-invite>Пригласить</button></div>`}
function inviteNudge(){const nt=nextTier();if(!nt)return '';return `<button class="link" data-invite style="font-size:14px">Пригласить друга — костюм «${esc(nt.t)}» для Циро</button>`}
/* «Что нового» — один раз для тех, кто занимался до обновления */
const NEWS_ID='upd-2026-11';
const CHANNEL='https://t.me/aybubenciro';
/* показываем один раз: отметка ставится сразу при показе, до конца этого открытия карточка видна, потом — никогда */
let NEWS_NOW=false,NEWS_CLOSED=false;
function whatsNew(){if(NEWS_CLOSED)return '';if(S.newsSeen===NEWS_ID&&!NEWS_NOW)return '';if(!Object.keys(S.done).length&&!(S.xp>0)){S.newsSeen=NEWS_ID;return ''}
  if(!NEWS_NOW){NEWS_NOW=true;S.newsSeen=NEWS_ID;save()}
  return `<section class="news-card slim"><span class="nc-dot" aria-hidden="true"></span><span class="nc-tx"><b>Я обновился!</b> Истории и задания дня</span><a class="nc-go" href="${CHANNEL}" target="_blank" rel="noopener" data-news-ch>Смотреть</a><button class="x" data-news-x aria-label="Скрыть">✕</button></section>`}
function wireNews(){const done=()=>{NEWS_CLOSED=true;const c=$('.news-card');c&&c.remove()};
  const x=$('[data-news-x]');if(x)x.onclick=done;
  const ch=$('[data-news-ch]');if(ch)ch.addEventListener('click',()=>{track('channel','news');setTimeout(done,600)})}
/* напоминания */
/* Циро спрашивает на экране огонька после урока. Пока человек не ответил — не больше трёх раз (S.ntAsk) и не чаще раза в день (S.ntAskDay):
   так вопрос приходит и на второй день, а не сгорает за три урока первого вечера (план удержания 14.12, п. 4). «Не сейчас» не считается отказом.
   Ещё один, последний шанс — когда серия дошла до 3 дней и есть что терять: тем, кто отказался или так и не ответил,
   но не тем, кто выключил напоминания сам (off). Вопрос и событие считаются один раз за урок, даже если экран итогов перерисовался. */
/* час напоминания «в это время»: сейчас, но в пределах 9–22 (ночью бот молчит) */
const ntHour=()=>Math.min(22,Math.max(9,new Date().getHours())),ntTime=()=>ntHour()+':00';
function notifAsk(){if(!TGW||!TGW.requestWriteAccess)return null;const n=S.notif,st=streakNow(),once=!LS||!LS.ntShown;let k=0,text='';
  if(!n&&(S.ntAsk||0)<3&&(S.ntAskDay!==today()||!once)){k=1;if(once){S.ntAsk=(S.ntAsk||0)+1;S.ntAskDay=today();save()}
    text=`Напомнить завтра в <span class="an-time">${ntTime()}</span>, чтобы огонёк не погас? Не чаще раза в день.`}
  else if((!n||(!n.on&&!n.off))&&!(n&&n.ask2)&&st>=3){k=2;if(once){S.notif=Object.assign({on:false,freq:1,hour:null},n||{},{ask2:today()});save()}
    text=`Огонёк горит уже ${st} ${plural(st,'день','дня','дней')}. Напомнить в Телеграме, если забудете? Не чаще раза в день.`}
  if(!k)return null;if(once){track('nt_ask',k);if(LS)LS.ntShown=1}
  return {k,text}}
/* Вопрос Циро на экране огонька (конец урока, макет 13.12) */
function askNotif(){const a=notifAsk();if(!a)return '';
  return `<div class="ask-nt" id="ask-nt" data-ask="${a.k}"><div class="an-say">${mascot('think','m-idle')}<p>${a.text}</p></div><div class="btns one"><button class="btn brand" data-nt="1">Да, в это время</button><button class="link" data-nt="2">Не сейчас</button></div></div>`}
function enableNotif(done,hour){if(!TGW||!TGW.requestWriteAccess){done&&done(false);return}
  try{TGW.requestWriteAccess(ok=>{S.notif=Object.assign({hour:null,freq:1},S.notif||{},{on:!!ok},ok&&hour!=null?{hour}:{});if(ok)delete S.notif.off;save();syncU(true,true);done&&done(!!ok)})}catch(e){done&&done(false)}}
const NT_HOURS=[null,9,12,15,18,19,20,21];
function notifRow(){const n=S.notif||{},on=!!(TGW&&n.on),can=!!(TGW&&TGW.requestWriteAccess);
  return `<div class="toggle"><span>Напоминания в Телеграме<br><span class="note">${can?'Не чаще раза в день и только если вы ещё не занимались':'Работают, когда приложение открыто в Телеграме'}</span></span><button class="switch" role="switch" id="sw-nt" aria-checked="${on}" aria-label="Напоминания" ${can?'':'disabled'}></button></div>
   ${on?`<div class="nt-opts"><div class="label">Во сколько</div><div class="chips" style="justify-content:flex-start">${NT_HOURS.map(h=>`<button class="chip2" data-nh="${h==null?'':h}" aria-pressed="${(n.hour??null)===h}">${h==null?'Когда обычно занимаюсь':h+':00'}</button>`).join('')}</div>
   <div class="label">Как часто</div><div class="chips" style="justify-content:flex-start">${[[1,'Каждый день'],[3,'Раз в 3 дня']].map(([v,t])=>`<button class="chip2" data-nf="${v}" aria-pressed="${(n.freq||1)===v}">${t}</button>`).join('')}</div></div>`:''}`}
function ntDone(box,t){if(box)box.innerHTML=`<div class="an-say">${mascot('happy','m-idle')}<p>${t}</p></div>`;if(window.onNtDone)onNtDone()}
function wireGrowth(){
  document.querySelectorAll('[data-invite]').forEach(b=>b.onclick=()=>invite(b));
  document.querySelectorAll('[data-nt]').forEach(b=>b.onclick=()=>{const box=$('#ask-nt'),k=box?box.dataset.ask:'1';
    if(b.dataset.nt==='1')enableNotif(ok=>{track(ok?'nt_yes':'nt_no',k);ntDone(box,ok?'Договорились! Выключить можно в профиле или кнопкой под сообщением.':'Хорошо, не буду. Если передумаете, включите в профиле.')},k==='1'?ntHour():null);
    else{track('nt_later',k);ntDone(box,'Хорошо, спрошу в другой раз.')}});
  /* выключил сам — больше не предлагаем */
  const sw=$('#sw-nt');if(sw)sw.onclick=()=>{if(S.notif&&S.notif.on){S.notif.on=false;S.notif.off=1;save();syncU(true,true);renderProfile()}else enableNotif(()=>renderProfile())};
  document.querySelectorAll('[data-nh]').forEach(b=>b.onclick=()=>{S.notif.hour=b.dataset.nh===''?null:+b.dataset.nh;save();syncU(true,true);renderProfile()});
  document.querySelectorAll('[data-nf]').forEach(b=>b.onclick=()=>{S.notif.freq=+b.dataset.nf;save();syncU(true,true);renderProfile()});
}
/* Обычный час занятий. Хватает и одного урока: новичку напоминание придёт в то же время, когда он занимался в первый раз. */
function prefHour(){const h=S.hrs||{},ks=Object.keys(h).filter(k=>h[k]>0&&+k>=0&&+k<24);if(!ks.length)return null;return +ks.sort((a,b)=>h[b]-h[a])[0]}
/* Краткий прогресс для содержательных напоминаний: сколько букв и уроков, следующий урок, сколько пора повторить */
function progressInfo(){try{const nx=LESSONS.find((l,i)=>unlocked(i)&&!S.done[l.id]);
  const c=lsGet(),cl=c&&LESSONS.find(l=>l.id===c.id);
  return Object.assign({l:learnedSet().size,d:Object.keys(S.done).length,nx:nx?nx.t:'',due:dueKeys().length},cl?{cur:{t:cl.t,k:c.k||'',n:lsLeft(c),at:c.at}}:{})}catch(e){return null}}
/* explicit=true — человек сам поменял настройки в приложении; иначе сервер главнее (кнопки «Реже» / «Не напоминать» в боте) */
/* NT_EDIT — когда человек последний раз сам менял напоминания. Ответ на запрос, отправленный раньше, его выбор не перекрывает
   (иначе «Да» в первые секунды после открытия отменялось старым ответом сервера). */
let syncT,syncX=false,NT_EDIT=0;
function syncU(now,explicit){if(!TGW)return;if(explicit){syncX=true;NT_EDIT=Date.now()}clearTimeout(syncT);syncT=setTimeout(()=>{const x=syncX;syncX=false;const sent=Date.now();
  api('/u',Object.assign({streak:streakNow(),day:S.lastDay,tz:-new Date().getTimezoneOffset(),hour:prefHour(),info:progressInfo()},x?{notif:S.notif||{on:false}}:{})).then(j=>{
   if(!j||!j.ok||!S.notif)return;if(!x&&NT_EDIT>=sent-1)return;const n=S.notif,ch=n.on!==j.on||(n.freq||1)!==j.freq||(n.hour??null)!==(j.hour??null);
   if(ch){if(n.on&&!j.on)n.off=1;   // выключил кнопкой под сообщением в боте
    n.on=j.on;n.freq=j.freq;n.hour=j.hour??null;save();if(location.hash.slice(1)==='profile')renderProfile()}}).catch(()=>{})},now?50:1500)}
/* старт: метка приглашения, «Заниматься 2 минуты» из бота */
(function(){
  const sp=(TGW&&TGW.initDataUnsafe&&TGW.initDataUnsafe.start_param)||'';
  if(/^r[a-z0-9]{6,16}$/.test(sp)&&!S.refBy&&!Object.keys(S.done).length&&(S.xp||0)<60){S.refBy=sp.slice(1);save()}
  setTimeout(()=>{refMe();syncU(true)},1500);
  /* Кнопка под напоминанием открывает приложение с меткой ?r=<тип>: считаем, кто пришёл по ней, и сразу начинаем урок */
  let rem='';try{rem=new URLSearchParams(location.search).get('r')||''}catch(e){}
  if(!/^[a-z0-9]{1,12}$/.test(rem))rem='';
  if(sp==='xmas')setTimeout(()=>{if(xmOn()&&!LS)startXm()},400);
  if(location.hash==='#go'||sp==='go'||rem){try{const q=new URLSearchParams(location.search);q.delete('r');const qs=q.toString();history.replaceState(null,'',location.pathname+(qs?'?'+qs:''))}catch(e){}
    setTimeout(()=>{if(rem)track('remind',rem);if(LS)return;const i=LESSONS.findIndex((l,i)=>unlocked(i)&&!S.done[l.id]);if(i<0)startPractice();else if(hearts()>0||freeL(LESSONS[i]))startLesson(LESSONS[i],false)},400)}
})();
