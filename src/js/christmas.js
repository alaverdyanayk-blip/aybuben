/* АРМЯНСКОЕ РОЖДЕСТВО, 6 января (временное, как js/newyear.js).
   Карточка на главной и короткое задание: послушать, прочитать, понять, собрать слово из букв, поздравить родных.
   Включено с XM_FROM до XM_UNTIL (не включая), потом пропадает само, без выкладки. Выключить раньше: XM_UNTIL='2000-01-01'.
   Прямая ссылка для постов: https://t.me/aybubenHAY_bot?startapp=xmas
   Счёт идёт через уже разрешённые сервером события story и share с меткой xmas-… (таблица «Рождественское поздравление» в статистике). */
const XM_FROM='2026-12-26',XM_UNTIL='2027-01-08',XM_ID='xmas27';
const XM_T='Շնորհավոր Սուրբ Ծնունդ',XM_R='шнорһавор сурб цнунд',XM_M='С Рождеством!';
const XM_MSG=XM_T+'։ 🎄';
const XM_INV='Говоришь по-армянски, а читать не умеешь? Циро научит, первый урок займёт 3 минуты.';
function xmOn(){const t=today();return t>=XM_FROM&&t<XM_UNTIL}
function xmCard(){if(!xmOn())return '';const dn=!!S.stQ[XM_ID];
  return `<button class="tile2 xm-card" id="xm">${mascot('cheer')}<span class="tx"><span class="lbl">6 января, армянское Рождество</span><b>${dn?'Поздравьте ещё кого-нибудь':'Поздравьте родных по-армянски'}</b><span class="more">${dn?'Открыть поздравление':'Прочитать и отправить, 2 минуты'}</span></span></button>`}
function wireXm(){const b=$('#xm');if(b)b.onclick=startXm}
const xmWord=(a,r,m)=>`<div class="xm-w"><span class="arm">${a}</span><span class="r">«${r}»</span><span class="m">${m}</span></div>`;
function startXm(){if(LS)return;track('story','xmas-open');
  const listen=`<p>Послушайте, как это звучит, и прочитайте вместе со мной.</p><div class="xm-ph"><span class="arm">${XM_T}</span>${spk2(XM_T)}</div>
   <div class="xm-ws">${xmWord('Շնորհավոր','шнорһавор','поздравляю, с праздником')}${xmWord('Սուրբ','сурб','святое')}${xmWord('Ծնունդ','цнунд','рождение, Рождество')}</div>`;
  const items=()=>[
    {type:'teach',title:'Поздравление на Рождество',html:listen,say:XM_T},
    CH('Что значит это поздравление?',XM_T,XM_M,['С Новым годом!','С днём рождения!'],{bigCls:'word',seen:()=>{if(!LS.mistakes)track('story','xmas-read')},
      right:()=>{if(!LS.mistakes)track('story','xmas-ok')},explain:'Слово <span class="a">Ծնունդ</span> значит «рождение», а <span class="a">Սուրբ Ծնունդ</span> это Рождество.'}),
    {type:'build',prompt:'Соберите слово «цнунд»',sub:'Рождество',tiles:['Ծ','ն','ու','ն','դ','տ','մ'],answers:[['Ծ','ն','ու','ն','դ']],letters:true,joiner:'',show:'Ծնունդ'}];
  startLesson({id:XM_ID,t:'Рождество',gen:items,fin:finishXm},true)}
function finishXm(){LS.state='end';const first=!S.stQ[XM_ID],fresh=!Object.keys(S.done).length;
  S.stQ[XM_ID]=1;if(first)addXP(10);checkAch();save();syncU();track('story','xmas-done');
  $('#lprog').style.width='100%';
  $('#ex').innerHTML=`<div class="end xm-end">${mascot('cheer','m-jump')}<h2>Вы прочитали поздравление!</h2>
   <div class="xm-ph"><span class="arm">${XM_T}</span>${spk2(XM_T)}</div>
   <p class="end-sub">Отправьте его бабушке, дедушке или всей семье.</p>
   <div class="xm-btns"><button class="btn plain" id="xm-copy">Скопировать текст</button></div>
   <div class="xm-inv"><p>Кто из друзей говорит по-армянски, но не читает?</p><button class="link" id="xm-inv">Позвать друга</button></div></div>`;
  $('#xm-copy').onclick=()=>{track('share','xmas-copy');xmCopy()};
  $('#xm-inv').onclick=e=>{track('share','xmas-inv');invite(e.currentTarget,XM_INV)};
  $('#lfoot').className='l-foot';foot(`<button class="btn plain" id="nxt">${fresh?'К первому уроку':'Готово'}</button><button class="btn" id="xm-send">Отправить родным</button>`);
  $('#xm-send').onclick=()=>{track('share','xmas-send');xmSend()};
  tapNext($('#nxt'),()=>{closeLesson();if(fresh)startLesson(LESSONS[0],false)});
  if(first){sWin();confetti()}}
function xmCopy(){const b=$('#xm-copy'),ok=()=>{if(b)b.textContent='Скопировано'},no=()=>{if(b)b.textContent='Не получилось скопировать'};
  try{navigator.clipboard.writeText(XM_MSG).then(ok,no)}catch(e){no()}}
/* Личное поздравление уходит без ссылки на бота: это слова человека, а не реклама. */
function xmSend(){
  if(TGW&&TGW.openTelegramLink)TGW.openTelegramLink('https://t.me/share/url?url='+encodeURIComponent(XM_MSG));
  else if(navigator.share)navigator.share({text:XM_MSG}).catch(()=>{});
  else xmCopy()}
