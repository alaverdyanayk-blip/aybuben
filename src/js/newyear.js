/* НОВОГОДНЕЕ ОФОРМЛЕНИЕ (временное).
   Включено само до NY_UNTIL (старый Новый год, 14 января, включительно), потом пропадает без выкладки.
   Выключить раньше для всех: NY_UNTIL='2000-01-01'. Человек может выключить у себя в профиле (S.nyOff).
   Циро в новогоднем наряде, только если человек не надел свой наряд из гардероба.
   Вариант «Снежный вечер» (выбор Гайка 10.12): вязаная шапка с армянским ромбом, снег и снежная шапка на главной карточке. */
const NY_FROM='2026-12-01',NY_UNTIL='2027-01-15';
HATS.add('nyA');
function nySeason(){const d=new Date(),t=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;return t>=NY_FROM&&t<NY_UNTIL}
function nyOn(){try{if(S.nyOff)return false}catch(e){}return nySeason()}
/* Украшения главной карточки: снег и снежная шапка */
function nyHeroFx(){if(!nyOn())return '';let h='';
 h+='<span class="ny-snow" aria-hidden="true"></span>';
 h+=`<svg class="ny-cap" viewBox="0 0 300 22" preserveAspectRatio="none" aria-hidden="true"><path d="M0 9Q10 0 26 4Q40 -1 56 5Q70 1 86 6Q100 0 118 5Q134 1 150 6Q166 0 182 5Q198 1 214 6Q228 0 246 5Q262 1 278 5Q292 2 300 9V12Q292 15 284 13Q278 21 270 14Q258 17 246 13Q238 19 230 13Q214 17 198 13Q190 20 180 13Q164 16 150 13Q140 18 130 13Q114 16 100 12Q92 19 84 13Q68 16 54 13Q46 20 38 13Q24 16 12 13Q6 16 0 12Z" fill="#FFFFFF"/><path d="M8 7Q30 2 56 6Q100 1 150 6Q200 1 246 6Q272 3 292 7" stroke="#DCE6F2" stroke-width="1.6" fill="none"/></svg>`;
 return h}
function nyHeroCls(){return nyOn()?' ny':''}
/* Новогодний наряд Циро (рисуется поверх фигуры, сам Циро не меняется) */
function nySvg(o){
 /* вязаная шапка с армянским ромбом на отвороте и помпоном */
 if(o==='nyA'){let rh='';for(let i=0;i<7;i++){const x=27+i*11;rh+=`<path d="M${x} 39.6l3.9 3.9-3.9 3.9-3.9-3.9Z" fill="${i%2?'#F0A23B':'#B3122E'}"/>`}
  return `<path d="M23 46C20 12 100 12 97 46Z" fill="#B3122E"/><path d="M41 43C38 31 44 21 52 16.5M60 43V14.5M79 43C82 31 76 21 68 16.5" stroke="#8C0E24" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".7"/><path d="M33 33C35 25 42 19.5 50 17.5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".22"/><rect x="19" y="36" width="82" height="15" rx="7.5" fill="#F7F1E8" stroke="#D3C4B4" stroke-width="1.2"/>${rh}<circle cx="60" cy="12" r="8.6" fill="#F7F1E8" stroke="#D3C4B4" stroke-width="1.2"/><path d="M55.5 9.5l3 2M61 6.8l1.4 3M64.5 13l-2.6 1.6" stroke="#D3C4B4" stroke-width="1.1" stroke-linecap="round"/>`}
 return ''}
/* Снег по всему экрану (поверх вкладок, под уроком, играми и шторками) */
function nyScreen(){let el=document.getElementById('ny-screen');
 if(!nyOn()){el&&el.remove();return}
 if(!el){el=document.createElement('div');el.id='ny-screen';el.setAttribute('aria-hidden','true');document.body.appendChild(el)}}
