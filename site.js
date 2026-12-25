/* Shared by every page: news list, track animation, small motion effects. */
{
const $=i=>document.getElementById(i),MAIL='teampradeepsk@gmail.com';
// Add an article: [outlet, title, date, link], newest first.
const NEWS=[
['Oklahoma State Athletics','Indian 800 m record falls on day one of a split-meet weekend','Jan 2026','https://okstate.com/news/2026/1/30/cowboy-cross-country-track-pradeep-kumar-breaks-indian-national-record-in-800-meters-as-cowboys-wrap-successful-first-day-of-split-meet-weekend'],
['The Bridge','A third national indoor record inside a year','Jan 2026','https://thebridge.in/athletics/pradeep-senthilkumar-national-record-indoor-800m-55829'],
['IndiaSportsHub','What 1:48.09 means for Indian middle-distance running','Jan 2026','https://indiasportshub.com/pradeep-senthilkumar-breaks-his-own-national-record-with-blistering-148-09-at-razorback-invitational/'],
['Lokmat Times','Record lowered again in Fayetteville','Jan 2026','https://www.lokmattimes.com/other-sports/pradeep-senthilkumar-betters-his-800-m-track-indoor-national-record-in-fayetteville'],
['The Bridge','The 17-year-old indoor record is broken','Feb 2025','https://thebridge.in/athletics/pradeep-senthilkumar-breaks-800m-short-track-national-record-51886'],
['Sportskeeda','Meet the new national record holder','Feb 2025','https://www.sportskeeda.com/athletics/news-who-pradeep-senthilkumar-all-need-know-national-record-holder'],
['The Hindu',"Beant Singh's under-20 meet record goes",'Jun 2022','https://www.thehindu.com/sport/athletics/pradeep-senthilkumar-breaks-beant-singhs-record/article65494583.ece/amp/']];
if($('list'))$('list').innerHTML=NEWS.map(n=>`<a href="${n[3]}"><b>${n[0]}</b><strong>${n[1]}</strong><span>${n[2]}</span></a>`).join('');
const O=window.Ottam,fan=O&&$('fancat')&&O.mount($('fancat'),'cheering');   // the cheetah; pages still work without mascot.js
addEventListener('ottam:finish',()=>{if(fan){fan.show('celebrating');setTimeout(()=>fan.show('cheering'),3600)}});
let sweep=()=>{};
// The track on the times page.
if($('lap')){
$('lanes').innerHTML=[0,1,2,3,4,5,6,7,8].map(k=>{const r=182.5+6.1*k;return `<rect x="${240-r}" y="${240-r}" width="${422+2*r}" height="${2*r}" rx="${r}"/>`}).join('');
const T=107.09,lap=$('lap'),L=lap.getTotalLength();let t0=0,raf=0;
const cat=O?O.face($('dot').parentNode,86):null;if(cat)$('dot').style.display='none';
const show=s=>{const d=s/T*2,f=s>=T?1:d%1,p=lap.getPointAtLength(f*L%L),c=Math.round(s*100),m=Math.floor(c/6000);
$('dot').setAttribute('cx',p.x);$('dot').setAttribute('cy',p.y);if(cat){cat.setAttribute('x',p.x-43);cat.setAttribute('y',p.y-45)}lap.style.strokeDasharray=f*L+' '+(L+10);
$('clock').textContent=m+':'+((c%6000)/100).toFixed(2).padStart(5,'0');
$('dist').textContent=s>=T?'800 meters, 2 laps':Math.floor(s/T*800)+' meters, lap '+(d<1?1:2)};
const stop=()=>{cancelAnimationFrame(raf);raf=0;show(T);$('run').textContent='Run it in real time'};
const step=n=>{const s=(n-t0)/1000;if(s>=T)return stop();show(Math.max(0,s));raf=requestAnimationFrame(step)};
$('run').onclick=()=>{if(raf)return stop();t0=performance.now();$('run').textContent='Skip to the finish';raf=requestAnimationFrame(step)};
// The clock sweeps through the race once when it comes into view.
sweep=()=>{const a=performance.now(),f=n=>{if(raf)return;const k=Math.min(1,Math.max(0,(n-a)/3200));show(k<1?T*(1-(1-k)**2):T);if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)};
}
const copy=async(t,ok,no)=>{try{await navigator.clipboard.writeText(t);ok()}catch{no()}};
if($('copymail'))$('copymail').onclick=()=>copy(MAIL,()=>$('copymail').textContent='Address copied',()=>$('copymail').textContent='Select the address below');

const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
if($('still'))$('still').onclick=()=>{const on=document.documentElement.classList.toggle('still');$('still').textContent=on?'Play':'Pause';$('still').setAttribute('aria-pressed',on)};
// Times count down to the real mark, then the original text is put back.
const count=el=>{const end=el.textContent,m=end.match(/^(?:(\d+):)?(\d+)(\.\d+)?$/);if(!m||/^20\d\d$/.test(end))return;const v=(+m[1]||0)*60+ +(m[2]+(m[3]||'')),dp=m[3]?2:0,a=performance.now();
const f=n=>{const k=Math.min(1,Math.max(0,(n-a)/1100));if(k>=1){el.textContent=end;return}const x=v+v*.07*(1-k)**3,q=Math.floor(x/60),z=(x-(m[1]?q*60:0)).toFixed(dp);el.textContent=m[1]?q+':'+z.padStart(dp?5:2,'0'):z;requestAnimationFrame(f)};requestAnimationFrame(f)};
const ease='cubic-bezier(.16,1,.3,1)';
const fx=el=>{if(el.id==='clock')return sweep();
if(el.matches('.bar i'))return el.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],{duration:1300,easing:ease});
if(el.matches('.num'))return count(el);
if(el.matches('.rec figure'))return el.animate([{clipPath:'inset(0 0 100% 0)',transform:'translateY(40px)'},{clipPath:'inset(0)',transform:'none'}],{duration:1000,easing:ease});};
if(!calm&&'IntersectionObserver' in window){const see=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){see.unobserve(e.target);fx(e.target)}}),{threshold:.05});
document.querySelectorAll('.num:not(#sc-time),.bar i,.rec figure,#clock').forEach(e=>see.observe(e))}
}

// Top menu as a dropdown: one "Menu" button that opens the page list.
{
const nav=document.querySelector('nav.menu');
if(nav&&!nav.classList.contains('dd')){
  const list=document.createElement('div');list.className='ddlist';list.id='ddlist';
  [...nav.querySelectorAll('a')].forEach(a=>list.append(a));
  const btn=document.createElement('button');btn.type='button';btn.className='ddbtn';
  btn.setAttribute('aria-expanded','false');btn.setAttribute('aria-controls','ddlist');
  const cur=list.querySelector('a.on');
  btn.setAttribute('aria-label','Menu');btn.innerHTML='<i aria-hidden="true"></i><i aria-hidden="true"></i><i aria-hidden="true"></i>';
  nav.append(btn,list);nav.classList.add('dd');
  const set=open=>{if(nav.classList.contains('open')===open)return;nav.classList.toggle('open',open);btn.setAttribute('aria-expanded',open);document.documentElement.classList.toggle('menu-open',open);const l=window.lenis;if(l)open?l.stop():l.start()};
  btn.addEventListener('click',()=>{const o=!nav.classList.contains('open');set(o);if(o)(cur||list.querySelector('a')).focus({preventScroll:true})});
  list.addEventListener('click',e=>{if(e.target.closest('a'))set(false)});
  document.addEventListener('click',e=>{if(!nav.contains(e.target))set(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){set(false);btn.focus()}});
}
}
