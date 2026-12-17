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
const O=window.Ottam,fan=O&&O.mount($('fancat'),'cheering');   // the cheetah; pages still work without mascot.js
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
// Connect by email opens the visitor's email app, or Gmail when no app opens. Your page always stays open:
// on a computer this happens in a new tab, and on a phone the app opens over the page.
const GMAIL='https://mail.google.com/mail/?view=cm&fs=1&to='+MAIL+'&su='+encodeURIComponent('Connecting with Pradeep');
for(const a of document.querySelectorAll('#connect a[href^="mailto:"]'))a.addEventListener('click',e=>{
  const tab=matchMedia('(pointer:coarse)').matches?null:open('','_blank');
  if(tab){
    e.preventDefault();
    tab.document.write('<!DOCTYPE html><html lang="en"><title>Email Pradeep</title><meta name="viewport" content="width=device-width"><body style="margin:0;min-height:100vh;display:grid;place-content:center;gap:18px;padding:24px;text-align:center;background:#cc0013;color:#fff3e0;font:600 22px/1.4 Helvetica,Arial,sans-serif"><div>Opening your email app</div><a style="color:#ffcb3d" href="'+GMAIL.replace(/&/g,'&amp;')+'">Use Gmail instead</a>');
    tab.document.close();tab.location.href=a.href;
    setTimeout(()=>{try{if(tab.closed||!tab.document.hasFocus())return;tab.opener=null;tab.location.replace(GMAIL)}catch{/* a web mail page is already open there */}},1500);
    return;
  }
  let left=false;const away=()=>{left=true};
  addEventListener('blur',away);addEventListener('pagehide',away);document.addEventListener('visibilitychange',away);
  setTimeout(()=>{
    removeEventListener('blur',away);removeEventListener('pagehide',away);document.removeEventListener('visibilitychange',away);
    if(left||document.hidden||!document.hasFocus())return;
    const w=open(GMAIL,'_blank');if(w)w.opener=null;else location.href=GMAIL;
  },1500);
});

const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
if($('still'))$('still').onclick=()=>{const on=document.documentElement.classList.toggle('still');$('still').textContent=on?'Play':'Pause';$('still').setAttribute('aria-pressed',on)};
// Times count down to the real mark, then the original text is put back.
const count=el=>{const end=el.textContent,m=end.match(/^(?:(\d+):)?(\d+)(\.\d+)?$/);if(!m||/^20\d\d$/.test(end))return;const v=(+m[1]||0)*60+ +(m[2]+(m[3]||'')),dp=m[3]?2:0,a=performance.now();
const f=n=>{const k=Math.min(1,Math.max(0,(n-a)/1100));if(k>=1){el.textContent=end;return}const x=v+v*.07*(1-k)**3,q=Math.floor(x/60),z=(x-(m[1]?q*60:0)).toFixed(dp);el.textContent=m[1]?q+':'+z.padStart(dp?5:2,'0'):z;requestAnimationFrame(f)};requestAnimationFrame(f)};
const ease='cubic-bezier(.16,1,.3,1)';
const fx=el=>{if(el.id==='clock')return sweep();
if(el.matches('.bar i'))return el.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],{duration:1300,easing:ease});
if(el.matches('.num'))return count(el);
if(el.matches('.rec figure'))return el.animate([{clipPath:'inset(0 0 100% 0)',transform:'translateY(40px)'},{clipPath:'inset(0)',transform:'none'}],{duration:1000,easing:ease});
el.animate([{transform:'translateX(-48px) skewX(-8deg)'},{transform:'none'}],{duration:800,easing:ease})};
if(!calm&&'IntersectionObserver' in window){const see=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){see.unobserve(e.target);fx(e.target)}}),{threshold:.05});
document.querySelectorAll('h2,.page h1,.lead,.end,.num,.bar i,.rec figure,#clock').forEach(e=>see.observe(e))}
}
