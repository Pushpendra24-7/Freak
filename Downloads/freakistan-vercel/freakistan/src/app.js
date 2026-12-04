"use strict";
/* ---------- helpers ---------- */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const mobile=innerWidth<800||/Mobi|Android/i.test(navigator.userAgent);
const store={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
const fmt=s=>{s=Math.max(0,s|0);const h=s/3600|0,m=(s%3600)/60|0,x=s%60;return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0')};
/* ===== CONFIG: the browser only ever talks to OUR /api (the real source stays hidden on the server) ===== */
const API='/api',FEED_URL=API+'/feed';
const liveUrl=()=>true;
const LITE=document.documentElement.classList.contains('lite');            // set by the tiny script in <head>
const NO3D=!!((navigator.connection||{}).saveData||(navigator.deviceMemory&&navigator.deviceMemory<=2));
let mx=0,my=0,mxp=innerWidth/2,myp=innerHeight/2;

/* ---------- mock catalogue ---------- */
const NAMES=["Loading.....","Crimson Meridian","Glass Orchid","Neon Requiem","The Gilded Hour","Midnight Cartographer","Violet Protocol","Ashes of Aurora","Mirror Season","Obsidian Lullaby","Last Train to Elysium","Silk & Cipher","Black Halo","Paper Moons","The Quiet Engine","Saffron Eclipse","Velour Divide","Lowlight","Orbit of Roses","Hollow Chandelier","Ember Syndicate","Nocturne 9","Cold Amber","After the Signal"];
const GEN=["Thriller","Romance","Couples","Amateur","Fetish","MILF"];
const T=NAMES.map((t,i)=>({id:i,t,g:[...new Set([GEN[i%6],GEN[(i*2+1)%6]])],r:(7+(i*7)%22/10).toFixed(1),sec:180,h:(i*47+330)%360,p:5+(i*37)%88}));
T[0].r="9.1";
const durTxt=t=>{const s=Math.round(t.sec||0);if(!s)return'';const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=String(s%60).padStart(2,'0');return h?h+':'+String(m).padStart(2,'0')+':'+x:m+':'+x};
function setDur(t){const v=durTxt(t);document.querySelectorAll('[data-dur="'+t.id+'"]').forEach(e=>e.textContent=v)}
function probeDurations(){}
function probeNow(list){const q=list.filter(t=>t.src&&!t.sec);let n=0;
 const next=()=>{const t=q[n++];if(!t)return;const v=document.createElement('video');let done=false;
  const fin=()=>{if(done)return;done=true;clearTimeout(to);v.removeAttribute('src');v.load();next()};
  const to=setTimeout(fin,8000);v.preload='metadata';v.muted=true;
  v.onloadedmetadata=()=>{if(isFinite(v.duration)&&v.duration>0){t.sec=v.duration;setDur(t)}fin()};v.onerror=fin;v.src=t.src};
 for(let i=0;i<3;i++)next()}
const art=(t,L)=>(L&&t.imgL||t.img)?`url('${L&&t.imgL||t.img}') center/cover no-repeat,#04090c`:`radial-gradient(120% 80% at ${20+t.id*13%60}% ${10+t.id*7%40}%,hsl(${t.h} 75% 42%),transparent 60%),conic-gradient(from ${t.id*31}deg at 75% 25%,hsl(${(t.h+70)%360} 65% 18%),#04090c,hsl(${t.h} 75% 28%),#04090c),#04090c`;
const SIL='<svg class="sil" viewBox="0 0 100 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><circle cx="50" cy="78" r="13"/><path d="M16 150c0-34 14-52 34-52s34 18 34 52z"/></svg>';
const DESC=["A signal returns to a city that stopped listening.","Two strangers trade secrets in a hotel that never closes.","Every mirror remembers a different version of you.","The last broadcast of a vanished orbital station."];
function escA(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
const card=(t,o={})=>{
  const multi=(t.videos&&t.videos.length>1)?`<span class="badge-multi">${t.videos.length} clips</span>`:'';
  const pics=(t.photos&&t.photos.length)?`<span class="badge-pics">${t.photos.length} pics</span>`:'';
  return `<article class="card" tabindex="0" data-id="${t.id}" aria-label="${escA(t.t)}">${o.n?`<i class="num">${o.n}</i>`:''}<div class="tilt"><div class="art" style="background:${t.img?'#04090c':art(t)}">${t.img?`<img src="${t.img}" alt="" loading="lazy" decoding="async">`:SIL}${multi}${pics}<div class="glare"></div></div>${o.p?`<div class="prog"><b style="width:${t.p}%"></b></div>`:''}<div class="cm"><b>${escA(t.t)}</b><small data-dur="${t.id}">${durTxt(t)}</small></div><div class="prev"><span>${t.g.join(' / ')}</span><em>&#9733; ${t.r}</em></div></div></article>`;
};
const makeRows=()=>[
 {h:"Trending now",id:"tr",l:VT().slice(0,12).map(t=>card(t))},
 {h:"Top 10 tonight",id:"t10",c:"top",l:VT().sort((a,b)=>b.r-a.r).slice(0,10).map((t,i)=>card(t,{n:i+1}))},
 {h:"Continue watching",id:"cw",l:VT().filter((t,i)=>i%4===1).map(t=>card(t,{p:1}))},
 {h:"New releases",id:"nr",l:VT().slice(12).map(t=>card(t))}
];
let ROWS=makeRows();
const rowsEl=$('#rows');
rowsEl.addEventListener('pointerover',e=>{const c=e.target.closest&&e.target.closest('.card');if(!c)return;const t=T[c.dataset.id];if(t&&t.src&&!t.sec&&!t.pr){t.pr=1;probeNow([t])}});
const sk=n=>Array.from({length:n},()=>'<div class="card sk"><div class="art"></div></div>').join('');
rowsEl.innerHTML=ROWS.map(r=>`<section class="row rv ${r.c||''}" id="${r.id}"><h3>${r.h}</h3><div class="track">${sk(7)}</div></section>`).join('');
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});
$$('.rv').forEach(r=>io.observe(r));
function fillRows(){
  ROWS=makeRows();
  $$('.row',rowsEl).forEach((el,i)=>{
    const track=$('.track',el);
    track.innerHTML=ROWS[i].l.join('');
    // staggered spin-in
    if(!reduce){
      $$('.card',track).forEach((c,j)=>{
        c.classList.add('spin-in');
        c.style.animationDelay=(j*0.06)+'s';
      });
    }
  });
  applyFilter();
}
setTimeout(fillRows,900);

/* ---------- filter / chips ---------- */
let cat=null;
const chips=$('#chips'),ind=$('#ind');
/* ---------- dynamic categories (popular WordPress tags / categories) + video-only category feed ---------- */
function isVid(t){return !t.feed||!!t.src||!!(t.videos&&t.videos.length)}
function VT(){return T.filter(isVid)}
function decEnt(v){const d=document.createElement('textarea');d.innerHTML=String(v==null?'':v);return d.value}
const catEl=document.createElement('section');catEl.className='catfeed';catEl.hidden=true;
catEl.innerHTML='<h3 id="cfH"></h3><div class="track" id="cfT"></div><div class="cf-foot"><button class="btn" id="cfMore" hidden>Load more videos</button><div id="cfMsg"></div></div>';
rowsEl.append(catEl);
const CF={spec:null,ids:new Set(),sources:[],busy:false,tok:0};
function qNow(){return $('#q').value.trim()}
const catMatch=(x,c)=>c.k==='g'?x.g.includes(c.name):(x[c.k]||[]).includes(c.id);
const hay=x=>(x.t+' '+(x.g||[]).join(' ')+' '+(x.terms||[]).map(t=>t.name).join(' ')).toLowerCase();
const cfNext=()=>CF.sources.find(s=>s.page<s.pages);
function cfAdd(list){
  const html=[];
  list.forEach(x=>{if(!isVid(x)||CF.ids.has(x.id))return;CF.ids.add(x.id);html.push(card(x))});
  if(html.length)$('#cfT').insertAdjacentHTML('beforeend',html.join(''));
  return html.length;
}
function cfFoot(){
  const more=!!cfNext(),b=$('#cfMore');
  b.hidden=!more;b.disabled=false;
  $('#cfMsg').textContent=CF.busy?'Loading…':(CF.ids.size?CF.ids.size+' videos'+(more?' loaded':''):(more?'':(CF.spec?'No videos found':'')));
  // keep pulling while the button is still on screen (infinite scroll)
  if(more&&!CF.busy)setTimeout(()=>{if(!catEl.hidden&&!b.hidden&&!CF.busy&&b.getBoundingClientRect().top<innerHeight+300)cfLoad()},60);
}
async function cfLoad(){
  if(!CF.spec||CF.busy||!cfNext())return;
  const tok=CF.tok;CF.busy=true;
  $('#cfMore').disabled=true;$('#cfMsg').textContent='Loading…';
  try{
    let guard=0;
    do{
      const sc=cfNext();if(!sc)break;
      const n=sc.page+1;
      const res=await fetch(FEED_URL+'?'+sc.param+'&per=24&page='+n);
      if(tok!==CF.tok)return;
      if(!res.ok)throw new Error(res.status);
      const j=await res.json();
      if(tok!==CF.tok)return;
      sc.pages=j.pages||0;sc.page=n;
      const r=addToCatalog((j.items||[]).map((p,i)=>mapPost(p,T.length+i)));
      cfAdd(r.all);
    }while(CF.ids.size<12&&cfNext()&&++guard<8);
  }catch(e){if(tok===CF.tok)toast('Could not load more videos')}
  finally{if(tok===CF.tok){CF.busy=false;cfFoot()}}
}
$('#cfMore').onclick=cfLoad;
new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)&&!catEl.hidden)cfLoad()},{rootMargin:'300px'}).observe($('#cfMore'));
/* one feed for both: a search (wins) or the selected category. Always: every video already loaded + every API page */
function refreshFeed(scrollTo_){
  const q=qNow(),c=cat;
  CF.tok++;CF.ids=new Set();CF.busy=false;CF.sources=[];CF.spec=null;
  $('#cfT').innerHTML='';
  let local=[];
  const tok=CF.tok,online=liveUrl(FEED_URL)&&T.some(x=>x.feed);
  if(q){
    const w=q.toLowerCase().split(/\s+/).filter(Boolean),ql=q.toLowerCase();
    CF.spec={name:'Results for \u201C'+q+'\u201D'};
    const score=x=>{const t=x.t.toLowerCase();return (t.includes(ql)?100:0)+(t.startsWith(ql)?50:0)+w.filter(k=>t.includes(k)).length*10};
    local=T.filter(x=>isVid(x)&&w.every(k=>hay(x).includes(k))).sort((a,b)=>score(b)-score(a));
    if(online){
      CF.sources.push({param:'search='+encodeURIComponent(q),page:0,pages:1});
    }
  }else if(c){
    CF.spec={name:c.name};
    local=T.filter(x=>catMatch(x,c));
    if(c.k!=='g')CF.sources.push({param:c.k+'='+c.id,page:0,pages:1});
  }
  $('#cfH').textContent=CF.spec?CF.spec.name:'';
  if(!CF.spec&&rowsDirty){rowsDirty=false;fillRows()}
  cfAdd(local);
  if(CF.sources.length)cfLoad();
  cfFoot();applyFilter();syncMore();
  if(q&&scrollTo_){const y=catEl.getBoundingClientRect().top+scrollY-130;if(Math.abs(y-scrollY)>innerHeight*.5)window.scrollTo({top:Math.max(0,y),behavior:'smooth'})}
}
let qTimer=0,lastQ='';
function runSearch(now){
  clearTimeout(qTimer);
  const go=()=>{const q=qNow();if(q===lastQ)return;lastQ=q;refreshFeed(true)};
  now?go():(qTimer=setTimeout(go,300));
}
function selectCat(c){cat=c;$('#q').value='';lastQ='';refreshFeed()}
function buildChips(list){
  $$('.chip',chips).forEach(x=>x.remove());
  cat=null;
  [null,...list].forEach(c=>{
    const b=document.createElement('button');b.className='chip';b.textContent=c?c.name:'All';b.setAttribute('aria-pressed',!c);
    b.onclick=()=>wipe(()=>{selectCat(c);$$('.chip',chips).forEach(x=>x.setAttribute('aria-pressed',x===b));moveInd()});
    chips.append(b);
  });
  if(CF.spec)refreshFeed();
  try{moveInd()}catch(e){}
}
async function loadCategories(){
  let list=[];
  try{const r=await fetch(API+'/terms');if(r.ok)list=await r.json()}catch(e){}
  if(!list.length){                                  // fallback: count the terms of the posts we already have
    const m=new Map();
    T.forEach(x=>(x.terms||[]).forEach(t=>{const key=t.k+t.id,e=m.get(key)||{k:t.k,id:t.id,name:t.name,count:0};e.count++;m.set(key,e)}));
    list=[...m.values()];
  }
  const by=new Map();
  list.filter(x=>x.name&&x.name.length>1&&!/^uncategori[sz]ed$/i.test(x.name)&&x.count>0)
      .sort((a,b)=>b.count-a.count)
      .forEach(x=>{const k=x.name.toLowerCase();if(!by.has(k))by.set(k,x)});
  const top=[...by.values()].slice(0,12);
  if(top.length)buildChips(top);
}
buildChips(GEN.map(name=>({k:'g',name})));          // demo mode keeps the placeholder genres; live feed replaces them
function moveInd(){const a=$('.chip[aria-pressed=true]');if(a)gsap.to(ind,{x:a.offsetLeft,width:a.offsetWidth,duration:reduce?0:.45,ease:'power3.out'})}
function applyFilter(){
  const on=!!(cat||qNow());
  $$('.row',rowsEl).forEach(r=>{r.hidden=on});
  catEl.hidden=!on;
}
$('#q').addEventListener('input',()=>runSearch(!qNow()));
$('#q').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();runSearch(true)}});
$('#q').addEventListener('search',()=>runSearch(true));
$('#sb').onclick=()=>{if(qNow()){runSearch(true);return}$('#srch').classList.toggle('open');$('#q').focus()};
$('#mq').onclick=()=>{scrollTo({top:innerHeight*.9});$('#srch').classList.add('open');$('#q').focus()};
$$('[data-go]').forEach(b=>b.onclick=()=>$(b.dataset.go).scrollIntoView({behavior:reduce?'auto':'smooth'}));

/* ---------- card tilt ---------- */
rowsEl.addEventListener('pointermove',e=>{const c=e.target.closest('.card');if(!c||reduce)return;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;c.style.setProperty('--rx',((.5-y)*16).toFixed(1)+'deg');c.style.setProperty('--ry',((x-.5)*18).toFixed(1)+'deg');c.style.setProperty('--gx',x*100+'%');c.style.setProperty('--gy',y*100+'%')});
rowsEl.addEventListener('pointerout',e=>{const c=e.target.closest('.card');if(c){c.style.setProperty('--rx','0deg');c.style.setProperty('--ry','0deg')}});
rowsEl.addEventListener('click',e=>{const c=e.target.closest('.card:not(.sk)');if(c)openModal(T[c.dataset.id],c)});
rowsEl.addEventListener('keydown',e=>{if(e.key==='Enter'){const c=e.target.closest('.card:not(.sk)');if(c)openModal(T[c.dataset.id],c)}});

/* ---------- toasts, ripple, burst, magnetic ---------- */
function toast(m){const t=document.createElement('div');t.className='toast glass';t.textContent=m;$('#toasts').append(t);gsap.from(t,{x:80,opacity:0,duration:.4});gsap.to(t,{opacity:0,x:80,delay:2.6,duration:.4,onComplete:()=>t.remove()})}
document.addEventListener('click',e=>{const b=e.target.closest('.btn');if(!b)return;const r=b.getBoundingClientRect(),s=document.createElement('span');s.className='rip';const d=Math.max(r.width,r.height);s.style.cssText=`width:${d}px;height:${d}px;left:${e.clientX-r.left-d/2}px;top:${e.clientY-r.top-d/2}px`;b.append(s);setTimeout(()=>s.remove(),600)});
function burst(el){const r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;for(let i=0;i<14;i++){const p=document.createElement('i');p.className='pt';p.style.cssText=`left:${cx}px;top:${cy}px;background:${['#ff3d6e','#4f7cff','#f5b942'][i%3]}`;document.body.append(p);const a=i/14*6.28,d=40+Math.random()*50;gsap.to(p,{x:Math.cos(a)*d,y:Math.sin(a)*d,opacity:0,scale:.2,duration:.8,ease:'power2.out',onComplete:()=>p.remove()})}}
document.addEventListener('pointermove',e=>{const m=e.target.closest&&e.target.closest('.mag');if(!m||reduce)return;const r=m.getBoundingClientRect();gsap.to(m,{x:(e.clientX-r.left-r.width/2)*.22,y:(e.clientY-r.top-r.height/2)*.3,duration:.3})});
document.addEventListener('pointerout',e=>{const m=e.target.closest&&e.target.closest('.mag');if(m)gsap.to(m,{x:0,y:0,duration:.5,ease:'elastic.out(1,.4)'})});

/* ---------- cursor + trail ---------- */
const cur=$('#cur'),trail=[];
if(matchMedia('(pointer:fine)').matches)for(let i=0;i<7;i++){const d=document.createElement('i');d.className='trail';const s=10-i;d.style.cssText=`width:${s}px;height:${s}px;margin:${-s/2}px;opacity:${.5-i*.06}`;document.body.append(d);trail.push({d,x:0,y:0})}
addEventListener('pointermove',e=>{mxp=e.clientX;myp=e.clientY;mx=e.clientX/innerWidth*2-1;my=-(e.clientY/innerHeight*2-1);cur.style.transform=`translate(${mxp}px,${myp}px)`});
function trailTick(){let px=mxp,py=myp;trail.forEach(t=>{t.x+=(px-t.x)*.35;t.y+=(py-t.y)*.35;t.d.style.transform=`translate(${t.x}px,${t.y}px)`;px=t.x;py=t.y})}

/* ---------- page-transition wipe ---------- */
function wipe(cb){if(reduce){cb();return}const w=$('#wipe');gsap.timeline().set(w,{display:'block',opacity:1,clipPath:`circle(0% at ${mxp}px ${myp}px)`}).to(w,{clipPath:`circle(150% at ${mxp}px ${myp}px)`,duration:.5,ease:'power2.in'}).add(cb).to(w,{opacity:0,duration:.5}).set(w,{display:'none'})}

/* ---------- modal ---------- */
const modal=$('#modal'),mbox=$('#mbox');let lastFocus=null,cur_t=null;
function openModal(t,from){cur_t=t;lastFocus=document.activeElement;
 $('#mart').style.background=art(t,1);$('#mart').innerHTML=t.img?'':SIL;
 $('#mtags').innerHTML=t.g.map(g=>`<span class="tag">${g}</span>`).join('');$('#mt').textContent=t.t;
 $('#mmeta').innerHTML=`<b>&#9733; ${t.r}</b><span class="r18">18+</span><span data-dur="${t.id}">${durTxt(t)}</span>${(t.videos&&t.videos.length>1)?`<span class="tag">${t.videos.length} clips</span>`:''}${(t.photos&&t.photos.length)?`<span class="tag">${t.photos.length} photos</span>`:''}`;
 $('#md').textContent=DESC[t.id%4];$('#mlike').setAttribute('aria-pressed','false');
 modal.hidden=false;$('#app').inert=true;
 if(!reduce&&from){const r=from.getBoundingClientRect(),b=mbox.getBoundingClientRect();
  gsap.fromTo(mbox,{x:r.left-b.left,y:r.top-b.top,scaleX:r.width/b.width,scaleY:r.height/b.height,transformOrigin:'0 0',opacity:.4},{x:0,y:0,scaleX:1,scaleY:1,opacity:1,duration:.55,ease:'power3.out',clearProps:'transform'});
  gsap.from('.mi',{y:24,opacity:0,stagger:.07,delay:.2,duration:.45})}
 $('#mclose').focus()}
function closeModal(){modal.hidden=true;$('#app').inert=false;if(lastFocus)lastFocus.focus()}
$('#mclose').onclick=closeModal;modal.addEventListener('click',e=>{if(e.target===modal)closeModal()});
$('#mlike').onclick=e=>{const b=e.currentTarget,on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',on);b.innerHTML=on?'&#9829; Liked':'&#9825; Like';if(on){burst(b);toast('Added to your list')}};
$('#mplay').onclick=()=>{closeModal();wipe(()=>openPlayer(cur_t))};
$('#hplay').onclick=()=>wipe(()=>openPlayer(T[0]));
$('#hinfo').onclick=e=>openModal(T[0],e.currentTarget);

/* ---------- profile menu ---------- */
const menu=$('#menu'),pb=$('#pb');
pb.onclick=()=>{menu.hidden=!menu.hidden;pb.setAttribute('aria-expanded',!menu.hidden)};
document.addEventListener('click',e=>{if(!e.target.closest('.pw')){menu.hidden=true;pb.setAttribute('aria-expanded','false')}});
$$('.menu button').forEach(b=>b.addEventListener('click',()=>{if(!['reset','surp'].includes(b.id))toast(b.textContent+' (demo)')}));
$('#surp').onclick=()=>{menu.hidden=true;openModal(T[Math.random()*T.length|0],pb)};
$('#reset').onclick=()=>{store.del('nn_age');location.reload()};
let theme=document.documentElement.getAttribute('data-theme')==='light'?'light':'dark';
function applyTheme(t){theme=t;document.documentElement.setAttribute('data-theme',t);store.set('fk_theme',t);
 const tc=$('#tc');if(tc)tc.content=t==='light'?'#eef1fb':'#070b16';
 const b=$('#theme');b.setAttribute('aria-label',t==='light'?'Switch to dark mode':'Switch to light mode')}
$('#theme').setAttribute('aria-label',theme==='light'?'Switch to dark mode':'Switch to light mode');
$('#theme').onclick=e=>{
 const next=theme==='dark'?'light':'dark',html=document.documentElement;
 if(document.startViewTransition&&!reduce){
  const r=e.currentTarget.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,rad=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
  const vt=document.startViewTransition(()=>{applyTheme(next);if(typeof snapGL==='function')snapGL()});
  vt.ready.then(()=>html.animate({clipPath:[`circle(0px at ${x}px ${y}px)`,`circle(${rad}px at ${x}px ${y}px)`]},{duration:700,easing:'cubic-bezier(.4,0,.2,1)',pseudoElement:'::view-transition-new(root)'})).catch(()=>{});
 }else{html.classList.add('theming');applyTheme(next);setTimeout(()=>html.classList.remove('theming'),600)}
};

/* ---------- player ---------- */
const player=$('#player'),pwrap=$('#pwrap'),scr=$('#scr'),sx=scr.getContext('2d'),seek=$('#seek'),vol=$('#vol');
const rv=$('#rv');
const P={ti:T[0],t:0,dur:180,playing:false,speed:1,vol:.7,muted:false,cc:true}; // shorter demo duration
const SUBS=["The city never sleeps. It only dims.","You said you'd leave before the signal.","Some doors only open from the inside.","Hold still. The light remembers.","We were never the ones being watched."];
let ac=null,osc=null,gn=null,idleT,gctx=null;
const gs=document.createElement('canvas');gs.width=4;gs.height=2;gctx=gs.getContext('2d',{willReadFrequently:true});
function audioOn(){if(ac)return;try{ac=new(window.AudioContext||window.webkitAudioContext)();osc=ac.createOscillator();gn=ac.createGain();const f=ac.createBiquadFilter();f.frequency.value=180;osc.type='sawtooth';osc.frequency.value=55;osc.connect(f).connect(gn).connect(ac.destination);osc.start();setVol()}catch(e){}}
function setVol(){rv.volume=P.vol;rv.muted=P.muted;if(gn)gn.gain.value=P.muted?0:P.vol*.05;vol.value=P.muted?0:P.vol*100;vol.style.setProperty('--p',vol.value+'%');$('#mute').textContent=P.muted?'Muted':'Vol'}
function buildClips(t){
  const bar=$('#clipsBar'),track=$('#clipsTrack');
  const vids=(t.videos&&t.videos.length)?t.videos:(t.src?[t.src]:[]);
  if(vids.length<=1){bar.hidden=true;track.innerHTML='';return}
  bar.hidden=false;
  track.innerHTML=vids.map((v,i)=>`<button class="clip-chip${i===0?' active':''}" data-i="${i}">Clip ${i+1}</button>`).join('');
  track.querySelectorAll('.clip-chip').forEach(b=>b.onclick=()=>{
    track.querySelectorAll('.clip-chip').forEach(x=>x.classList.remove('active'));
    b.classList.add('active');
    switchClip(+b.dataset.i);
  });
}
function switchClip(i){
  const t=P.ti;const vids=(t.videos&&t.videos.length)?t.videos:(t.src?[t.src]:[]);
  if(!vids[i])return;
  setPlay(false);
  t.src=vids[i];
  P.t=0;P.dur=0;
  seek.value=0;seek.max=1;seek.style.setProperty('--p','0%');
  rv.src=t.src;rv.playbackRate=P.speed;rv.currentTime=0;
  $('#tm').textContent='0:00 / --:--';
  setPlay(true);
}
function buildPhotos(t){
  const bar=$('#photosBar'),track=$('#photosTrack');
  const ph=t.photos||[];
  if(!ph.length){bar.hidden=true;track.innerHTML='';return}
  bar.hidden=false;
  track.innerHTML=ph.slice(0,40).map((u,i)=>`<div class="photo-thumb" data-i="${i}"><img src="${(t.photosT&&t.photosT[i])||u}" loading="lazy" decoding="async" alt="Photo ${i+1}"></div>`).join('');
  track.querySelectorAll('.photo-thumb').forEach(el=>el.onclick=e=>{
    e.stopPropagation();
    lxOpen(ph,+el.dataset.i);
  });
}
/* ---------- photo lightbox: next / previous ---------- */
const LX={list:[],i:0};
function lxShow(i){
  const n=LX.list.length;if(!n)return;
  LX.i=((i%n)+n)%n;
  const img=$('#lxImg');
  img.style.opacity='.35';
  img.onload=img.onerror=()=>{img.style.opacity='1'};
  img.src=LX.list[LX.i];
  img.alt='Photo '+(LX.i+1);
  $('#lxCount').textContent=(LX.i+1)+' / '+n;
  // warm the cache for the neighbours so next/prev feels instant
  [LX.i+1,LX.i-1].forEach(j=>{const u=LX.list[((j%n)+n)%n];if(u&&u!==LX.list[LX.i]){const im=new Image();im.src=u}});
  // keep the thumbnail strip in sync so you land on the right spot after closing
  const tr=$('#photosTrack'),th=tr&&tr.children[LX.i];
  if(th)tr.scrollTo({left:th.offsetLeft-(tr.clientWidth-th.clientWidth)/2,behavior:'auto'});
}
function lxOpen(list,i){
  LX.list=list.slice();
  $('#lightbox').classList.toggle('single',LX.list.length<2);
  $('#lightbox').hidden=false;
  lxShow(i);
}
const lxStep=d=>lxShow(LX.i+d);
function closeLx(){const lb=$('#lightbox');if(!lb)return;lb.hidden=true;$('#lxImg').removeAttribute('src')}
const recCache=new Map();
function slugFromLink(u){try{const p=new URL(u).pathname.replace(/\/$/,'').split('/').pop();return p||''}catch(e){return ''}}
function titleWords(s){
  return String(s||'').toLowerCase().replace(/[^a-z0-9\s]/g,' ').split(/\s+/).filter(w=>w.length>2 && !['the','and','for','with','from','this','that','girl','video','mms','xxx','desi','hot','sex','fuck','fucking'].includes(w));
}
function scoreRelated(a,b){
  if(!a||!b)return 0;
  let s=0;
  const wa=new Set(titleWords(a.t)), wb=titleWords(b.t);
  wb.forEach(w=>{if(wa.has(w))s+=3});
  const ca=new Set(a.categories||[]), ta=new Set(a.tags||[]);
  (b.categories||[]).forEach(c=>{if(ca.has(c))s+=5});
  (b.tags||[]).forEach(t=>{if(ta.has(t))s+=8});
  if(a.link&&b.link&&a.link===b.link)s-=100;
  if(a.wpId&&b.wpId&&a.wpId===b.wpId)s-=100;
  return s;
}
/* ===== Recommendations: drawn from ALL videos (already loaded + every API page) ===== */
let feedPromise=null,rowsDirty=false,recTok=0;
const REC={t:null,pool:[],shown:0,busy:false,rnd:new Map()};
const REC_BATCH=20;
const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cssUrl=u=>String(u).replace(/['"()\\\s]/g,c=>'%'+c.charCodeAt(0).toString(16).padStart(2,'0'));
const playable=x=>!x.feed||!!x.src||!!(x.videos&&x.videos.length);
const catKey=x=>x.wpId?'w'+x.wpId:(x.link||'i'+x.id);
const canFetchMore=()=>liveUrl(FEED_URL)&&feedPage&&feedPage<feedPages;
/* put posts into the shared catalogue T (id must equal index in T). returns canonical objects + the brand-new ones */
function addToCatalog(items){
  const all=[],fresh=[];
  (items||[]).forEach(it=>{
    const ex=T.find(x=>(it.wpId&&x.wpId===it.wpId)||(it.link&&x.link===it.link));
    if(ex){all.push(ex);return}
    it.id=T.length;T.push(it);all.push(it);fresh.push(it);
  });
  if(fresh.length)rowsDirty=true;
  return{all,fresh};
}
/* same thing the "Load more videos" button does - shared so both can never fetch the same page twice */
function loadMoreFeed(){
  if(feedPromise)return feedPromise;
  if(!canFetchMore())return Promise.resolve(null);
  feedPromise=(async()=>{
    try{
      const items=await fetchFeed(feedPage+1,T.length);
      const r=addToCatalog(items);
      probeDurations(r.fresh);
      return r;
    }finally{feedPromise=null;syncMore()}
  })();
  return feedPromise;
}
function recRnd(k){let v=REC.rnd.get(k);if(v===undefined){v=Math.random();REC.rnd.set(k,v)}return v}
/* every playable video in the catalogue, best matches first, then the rest in a stable random order */
function rankPool(t){
  const seen=new Set([catKey(t)]),out=[];
  T.forEach(x=>{
    if(!x||x===t||!playable(x))return;
    const k=catKey(x);if(seen.has(k))return;seen.add(k);
    out.push({x,k,s:Math.max(0,scoreRelated(t,x))});
  });
  out.sort((a,b)=>b.s-a.s||recRnd(a.k)-recRnd(b.k));
  return out.map(o=>o.x);
}
function recCardHTML(x,i){
  const bg=x.img?`url('${cssUrl(x.img)}') center/cover no-repeat,#04090c`:art(x);
  const n=(x.videos&&x.videos.length)||0;
  return `<div class="rec-card" data-ri="${i}"><div class="rart" style="background:${bg}"></div><div class="rmeta"><b>${esc(x.t)}</b><small>${n>1?n+' clips':'Play'}</small></div></div>`;
}
function setRecMore(track,on){
  const old=track.querySelector('.rec-more');if(old)old.remove();
  if(on)track.insertAdjacentHTML('beforeend','<div class="rec-more">Loading more…</div>');
}
function renderRecBatch(){
  const track=$('#recsTrack');if(!track)return false;
  if(REC.shown>=REC.pool.length)return false;
  const from=REC.shown,to=Math.min(REC.pool.length,from+REC_BATCH);
  REC.shown=to;
  setRecMore(track,false);
  track.insertAdjacentHTML('beforeend',REC.pool.slice(from,to).map((x,k)=>recCardHTML(x,from+k)).join(''));
  return true;
}
/* show next batch; when the pool runs dry pull the next API page (like Load more) and keep going */
async function recMore(){
  if(REC.busy)return;
  const tok=recTok,track=$('#recsTrack');if(!track)return;
  if(renderRecBatch())return;
  REC.busy=true;
  try{
    for(let tries=0;tries<3&&canFetchMore();tries++){
      setRecMore(track,true);
      const r=await loadMoreFeed();
      if(tok!==recTok)return;               // user switched video meanwhile
      if(!r)break;
      const have=new Set(REC.pool.map(catKey));have.add(catKey(REC.t));
      const add=r.all.filter(x=>playable(x)&&!have.has(catKey(x)));
      add.sort((a,b)=>Math.max(0,scoreRelated(REC.t,b))-Math.max(0,scoreRelated(REC.t,a))||recRnd(catKey(a))-recRnd(catKey(b)));
      if(add.length){REC.pool.push(...add);break}
    }
  }catch(e){console.warn('recs: load more failed',e)}
  finally{if(tok===recTok){REC.busy=false;setRecMore(track,false)}}
  if(tok===recTok)renderRecBatch();
}
function recNeedsMore(){
  const tr=$('#recsTrack');
  if(!tr||!tr.clientWidth)return;            // player not laid out yet
  if(tr.scrollWidth-tr.scrollLeft-tr.clientWidth<420)recMore();
}
(function bindRecs(){
  const track=$('#recsTrack');if(!track)return;
  track.addEventListener('scroll',recNeedsMore,{passive:true});
  track.addEventListener('click',e=>{
    const el=e.target.closest('.rec-card');if(!el)return;
    const item=REC.pool[+el.dataset.ri];if(item)openPlayer(item);
  });
})();
async function fetchRelatedByTaxonomy(t){
  if(!t.feed)return[];
  const tags=(t.tags||[]).slice(0,4),cats=(t.categories||[]).slice(0,2);
  const ex=t.wpId?'&exclude='+t.wpId:'';
  const seen=new Set([t.wpId].filter(Boolean)),results=[];
  async function pull(params){
    try{
      const res=await fetch(FEED_URL+'?'+params+'&per=15'+ex);
      if(!res.ok)return;
      const j=await res.json();
      (j.items||[]).forEach(p=>{
        if(seen.has(p.id))return;seen.add(p.id);
        const m=mapPost(p,T.length+results.length);
        if(m.src||m.videos.length)results.push(m);
      });
    }catch(e){console.warn('related pull failed',params,e)}
  }
  if(tags.length)await pull('tags='+tags.join(','));
  if(results.length<12&&cats.length)await pull('categories='+cats.join(','));
  if(results.length<10&&t.t){
    const words=titleWords(t.t).slice(0,4);
    if(words.length)await pull('search='+encodeURIComponent(words.join(' ')));
  }
  return results;
}
async function buildRecs(t){
  const track=$('#recsTrack'),bar=$('#recsBar');
  if(!track||!bar)return;
  const tok=++recTok;
  bar.hidden=false;
  REC.t=t;REC.busy=false;REC.rnd=new Map();
  // 1) instantly: EVERY playable video already in the catalogue (incl. everything loaded via "Load more")
  REC.pool=rankPool(t);REC.shown=0;
  track.innerHTML='';track.scrollLeft=0;
  if(!renderRecBatch())track.innerHTML='<div style="padding:12px 8px;color:#94a3b8;font-size:13px">Loading related videos…</div>';
  setTimeout(()=>{if(tok===recTok)recNeedsMore()},400);
  // 2) bring in the best taxonomy matches from the API and fold them into the same catalogue
  try{
    const tax=await fetchRelatedByTaxonomy(t);
    if(tok!==recTok)return;
    if(tax.length){
      addToCatalog(tax);
      const ranked=rankPool(t);
      if(track.scrollLeft<40){                     // user hasn't scrolled yet -> best matches go first
        REC.pool=ranked;REC.shown=0;track.innerHTML='';renderRecBatch();
      }else{                                       // already browsing -> don't shuffle what they see
        const shownKeys=new Set(REC.pool.slice(0,REC.shown).map(catKey));
        REC.pool=[...REC.pool.slice(0,REC.shown),...ranked.filter(x=>!shownKeys.has(catKey(x)))];
      }
    }
  }catch(e){console.warn('buildRecs api',e)}
  if(tok!==recTok)return;
  if(!REC.pool.length)recMore();                   // nothing local at all -> pull a page from the API
  else if(!track.children.length)track.innerHTML='<div style="padding:12px 8px;color:#94a3b8;font-size:13px">No related videos found</div>';
}
function openPlayer(t){
  if(t.feed&&!t.src&&!(t.videos&&t.videos.length)){toast('No playable video file found in this post');return}
  // normalize videos list
  if((!t.videos||!t.videos.length)&&t.src)t.videos=[t.src];
  if(t.videos&&t.videos.length&&!t.src)t.src=t.videos[0];
  P.ti=t;P.t=0;P.playing=false;
  const isReal = !!t.src;
  P.dur = isReal ? 0 : 180;
  seek.max = isReal ? 1 : 180;
  seek.value = 0;
  seek.style.setProperty('--p','0%');
  scr.style.display = isReal ? 'none' : 'block';
  rv.style.display = isReal ? 'block' : 'none';
  if(isReal){
    rv.removeAttribute('src');
    rv.src = t.src;
    rv.playbackRate = P.speed;
    rv.currentTime = 0;
  } else {
    rv.removeAttribute('src');
  }
  setVol();
  $('#ptl').textContent = t.t;
  $('#tm').textContent = isReal ? '0:00 / --:--' : '0:00 / 3:00';
  buildClips(t);
  buildPhotos(t);
  buildRecs(t);
  player.hidden = false;
  $('#app').inert = true;
  document.body.style.overflow = 'hidden';
  setPlay(true);
  $('#pback').focus();
  wake();
  // scroll player top
  player.scrollTop=0;
}
$('#lxClose').onclick=closeLx;
$('#lxPrev').onclick=e=>{e.stopPropagation();lxStep(-1)};
$('#lxNext').onclick=e=>{e.stopPropagation();lxStep(1)};
$('#lightbox').onclick=e=>{if(e.target.id==='lightbox'||e.target.id==='lxClose')closeLx()};
(function(){let x0=null;const lb=$('#lightbox');
 lb.addEventListener('touchstart',e=>{x0=e.touches.length===1?e.touches[0].clientX:null},{passive:true});
 lb.addEventListener('touchend',e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>50)lxStep(dx<0?1:-1)},{passive:true})})();
function closePlayer(){if(player.hidden)return;store.set('nn_t'+P.ti.id,P.t|0);setPlay(false);player.hidden=true;$('#app').inert=false;document.body.style.overflow='';if(document.fullscreenElement)document.exitFullscreen();closeLx();if(rowsDirty){rowsDirty=false;fillRows()}}
function setPlay(on){P.playing=on;if(P.ti.src){if(on){const pr=rv.play();if(pr)pr.catch(()=>{P.playing=false;$('#pp').innerHTML='&#9654;'})}else rv.pause()}$('#pp').innerHTML=on?'&#10074;&#10074;':'&#9654;';$('#pp').setAttribute('aria-label',on?'Pause':'Play');if(on){if(!P.ti.src)audioOn();if(ac&&!P.ti.src&&ac.state==='suspended')ac.resume()}else if(ac)ac.suspend()}
const togglePlay=()=>setPlay(!P.playing);
function wake(){pwrap.classList.remove('idle');clearTimeout(idleT);idleT=setTimeout(()=>{if(P.playing)pwrap.classList.add('idle')},2800)}
pwrap.addEventListener('pointermove',wake);
pwrap.addEventListener('pointerdown',wake);
pwrap.addEventListener('click',e=>{if(e.target===scr||e.target===rv||e.target.id==='cc')togglePlay()});
// touch: show controls on any touch
pwrap.addEventListener('touchstart',()=>{wake()}, {passive:true});
$('#pp').onclick=togglePlay;$('#pback').onclick=closePlayer;
const seekTo=s=>{P.t=Math.max(0,Math.min(P.dur,s));if(P.ti.src)rv.currentTime=P.t};
seek.oninput=()=>seekTo(+seek.value);
seek.addEventListener('pointermove',e=>{
  const r=seek.getBoundingClientRect(),f=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width));
  $('#tip').textContent = P.dur > 0 ? fmt(f * P.dur) : '0:00';
  $('#tip').style.left = (f * 100) + '%';
});
vol.oninput=()=>{P.vol=vol.value/100;P.muted=false;setVol()};
$('#mute').onclick=()=>{P.muted=!P.muted;setVol()};
$('#cct').onclick=e=>{P.cc=!P.cc;e.currentTarget.setAttribute('aria-pressed',P.cc)};
$('#spd').onclick=e=>{const s=[.5,1,1.5,2];P.speed=s[(s.indexOf(P.speed)+1)%4];rv.playbackRate=P.speed;e.currentTarget.innerHTML=P.speed+'&times;'};
$('#fs').onclick=()=>document.fullscreenElement?document.exitFullscreen():pwrap.requestFullscreen&&pwrap.requestFullscreen();
rv.addEventListener('loadedmetadata',()=>{
  if(rv.duration && isFinite(rv.duration) && rv.duration > 0){
    P.dur = rv.duration;
    seek.max = P.dur;
    seek.value = rv.currentTime || 0;
    seek.style.setProperty('--p', ((rv.currentTime||0)/P.dur*100)+'%');
    $('#tm').textContent = fmt(rv.currentTime||0) + ' / ' + fmt(P.dur);
  }
});
rv.addEventListener('error',()=>{if(rv.getAttribute('src'))toast('This video could not be loaded')});
$('#pip').onclick=async()=>{try{if(P.ti.src){await rv.requestPictureInPicture();return}const v=$('#pipv');v.srcObject=scr.captureStream(30);await v.play();await v.requestPictureInPicture()}catch(e){toast('Picture-in-picture is not available here')}};
/* procedural film frame */
function drawScr(){const c=sx,W=640,H=360,t=P.t,h=P.ti.h+Math.sin(t*.1)*30;
 const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,`hsl(${h} 65% 10%)`);g.addColorStop(1,`hsl(${h+50} 70% 5%)`);c.fillStyle=g;c.fillRect(0,0,W,H);
 for(let i=0;i<4;i++){const x=(Math.sin(t*.3+i*1.7)*.5+.5)*W,y=(Math.cos(t*.23+i*2.3)*.5+.5)*H,r=c.createRadialGradient(x,y,0,x,y,140);r.addColorStop(0,`hsla(${h+i*40},85%,50%,.5)`);r.addColorStop(1,`hsla(${h+i*40},85%,50%,0)`);c.fillStyle=r;c.fillRect(0,0,W,H)}
 const sx0=W*.5+Math.sin(t*.2)*40;c.fillStyle='rgba(0,0,0,.8)';c.beginPath();c.arc(sx0,150,32,0,7);c.fill();c.beginPath();c.moveTo(sx0-100,H);c.quadraticCurveTo(sx0-90,200,sx0,185);c.quadraticCurveTo(sx0+90,200,sx0+100,H);c.fill();
 c.fillStyle='rgba(245,185,66,.04)';for(let y=(t*18)%4;y<H;y+=4)c.fillRect(0,y,W,1)}
let gf=0;
function ambient(){let d;try{gctx.drawImage(P.ti.src?rv:scr,0,0,4,2);d=gctx.getImageData(0,0,4,2).data}catch(e){return}const cs=[];for(let i=0;i<4;i++){const a=i*4,b=(i+4)*4;cs.push(`rgb(${(d[a]+d[b])>>1},${(d[a+1]+d[b+1])>>1},${(d[a+2]+d[b+2])>>1})`)}$('#glow').style.background=`linear-gradient(90deg,${cs.join(',')})`}
function playerTick(dt){
  if(P.ti.src){
    P.t = rv.currentTime || 0;
    if(rv.duration && isFinite(rv.duration) && rv.duration > 0){
      if(Math.abs(rv.duration - P.dur) > 0.5){
        P.dur = rv.duration;
        seek.max = P.dur;
      }
    }
    if(rv.ended && P.playing) setPlay(false);
  } else if(P.playing){
    P.t = Math.min(P.dur, P.t + dt * P.speed);
    if(P.t >= P.dur) setPlay(false);
  }
  if(!P.ti.src) drawScr();
  if(++gf % 6 === 0) ambient();
  const total = P.dur > 0 ? P.dur : 1;
  seek.value = P.t;
  seek.style.setProperty('--p', (P.t / total * 100) + '%');
  $('#tm').textContent = fmt(P.t) + ' / ' + (P.dur > 0 ? fmt(P.dur) : '--:--');
  $('#cc').textContent = P.cc && !P.ti.src ? SUBS[(P.t / 6 | 0) % SUBS.length] : '';
}

/* ---------- boss + shortcuts ---------- */
function boss(){closePlayer();$('#boss').hidden=false;$('#app').inert=true}
function unboss(){$('#boss').hidden=true;$('#app').inert=false}
$('#boss').addEventListener('click',unboss);
addEventListener('keydown',e=>{
 if(!$('#boss').hidden){unboss();return}
 const k=e.key.toLowerCase(),pOpen=!player.hidden;
 if(k==='escape'){if(!$('#lightbox').hidden){closeLx();return}if(pOpen)closePlayer();else if(!modal.hidden)closeModal();return}
 if(!$('#lightbox').hidden&&(k==='arrowleft'||k==='arrowright')){lxStep(k==='arrowright'?1:-1);e.preventDefault();return}
 if(pOpen){
  if(k==='b'){boss();return}
  if(k===' '&&!e.target.matches('input[type=range]')){e.preventDefault();togglePlay()}
  else if(k==='arrowleft'){seekTo(P.t-5);e.preventDefault()}
  else if(k==='arrowright'){seekTo(P.t+5);e.preventDefault()}
  else if(k==='arrowup'){P.vol=Math.min(1,P.vol+.1);P.muted=false;setVol();e.preventDefault()}
  else if(k==='arrowdown'){P.vol=Math.max(0,P.vol-.1);setVol();e.preventDefault()}
  else if(k==='f')$('#fs').click();
  else if(k==='m')$('#mute').click();
  else if(k==='c')$('#cct').click();
  wake();
 }
 if(k==='tab'){const box=!modal.hidden?mbox:!$('#gate').hidden?$('.gcard'):pOpen?player:null;if(!box)return;const f=$$('button,input,a[href]',box).filter(x=>x.offsetParent&&!x.disabled);if(!f.length)return;const a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}
});
addEventListener('keyup',e=>{if(e.key===' '&&!player.hidden&&!e.target.matches('input[type=range]'))e.preventDefault()});

/* ---------- THREE.js: nebula + particles + interactive 3D model ---------- */
let R,scene,cam,bgScene,bgCam,bgMat,pMat,rig,girl,gMat,aura,auraMat,contact,contactMat,sprite,ptLight,ambL,hemiL,raf=0,gateMode=true,last=0,scrollY=0,sv=0,th=0,_v;
const LIGHTS=[],clock={t:0},RU={};
const IX={yaw:0,vyaw:0,spin:0,spinning:false,drag:false,lx:0,moved:0,hover:0,hoverT:0,used:false,reveal:0,texOk:false,gone:false,started:false,idle:0};
const wrapPI=a=>((a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;
function snapGL(){th=theme==='light'?1:0}

/* decode the baked mesh (int16 pos, int8 normals, uint16 uv, uint16 index) */
function buildGirlGeometry(){
 const n=57372,ni=297882,buf=GIRL_BUF;
 const p16=new Int16Array(buf,0,n*3),n8=new Int8Array(buf,n*6,n*4),uv16=new Uint16Array(buf,n*10,n*2),ix=new Uint16Array(buf,n*14,ni);
 const pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2);
 for(let i=0;i<n;i++){
  pos[i*3]=p16[i*3]/32767*.6;pos[i*3+1]=p16[i*3+1]/32767*.6;pos[i*3+2]=p16[i*3+2]/32767*.6;
  nor[i*3]=n8[i*4]/127;nor[i*3+1]=n8[i*4+1]/127;nor[i*3+2]=n8[i*4+2]/127;
  uv[i*2]=uv16[i*2]/65535;uv[i*2+1]=uv16[i*2+1]/65535}
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
 g.setIndex(new THREE.BufferAttribute(ix,1));g.computeBoundingSphere();return g}

function initGL(){try{_initGL()}catch(err){R=null;console.warn('WebGL unavailable',err)}}
let GIRL_BUF=null;
function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.async=true;s.onload=ok;s.onerror=no;document.head.append(s)})}
/* no WebGL / data-saver: keep the player + cursor ticking without the 3D scene */
function startMini(){
  if(R||raf)return;
  const m=now=>{raf=requestAnimationFrame(m);const dt=Math.min(.05,(now-last)/1000||.016);last=now;if(!player.hidden)playerTick(dt);trailTick()};
  raf=requestAnimationFrame(m);
}
/* three.js (600 KB) and the 1.4 MB model load AFTER the page is interactive, never block first paint */
async function loadGL(){
  if(NO3D){startMini();return}
  try{
    const [,buf]=await Promise.all([loadScript('/assets/three.min.js'),fetch('/assets/girl.bin').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()})]);
    GIRL_BUF=buf;initGL();
  }catch(e){console.warn('3D skipped',e)}
  if(!R)startMini();
}
function _initGL(){
 if(!window.THREE){return}
 th=theme==='light'?1:0;_v=new THREE.Vector3();
 R=new THREE.WebGLRenderer({canvas:$('#gl'),antialias:!LITE,alpha:false,powerPreference:'high-performance'});
 R.setPixelRatio(Math.min(devicePixelRatio,LITE?1:1.5));R.setSize(innerWidth,innerHeight,false);R.autoClear=false;

 /* background: nebula (dark) / soft pastel haze (light) */
 bgScene=new THREE.Scene();bgCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
 bgMat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{uT:{value:0},uS:{value:0},uL:{value:th},uR:{value:new THREE.Vector2(innerWidth,innerHeight)},uM:{value:new THREE.Vector2(.5,.5)}},
  vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`precision highp float;uniform float uT,uS,uL;uniform vec2 uR,uM;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
  float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<${mobile?3:5};i++){s+=a*n(p);p=p*2.02+vec2(1.7,9.2);a*=.5;}return s;}
  void main(){
    float asp=uR.x/uR.y;
    vec2 uv=gl_FragCoord.xy/uR;
    vec2 p=(uv-.5)*vec2(asp,1.)*2.4;
    vec2 m=(uM-.5)*vec2(asp,1.)*2.4;
    float t=uT*.05+uS*.4;
    vec2 q=vec2(fbm(p+t),fbm(p+vec2(5.2,1.3)-t));
    vec2 r=vec2(fbm(p+2.8*q+vec2(1.7,9.2)+t*1.1),fbm(p+2.8*q+vec2(8.3,2.8)-t));
    float f=fbm(p+2.5*r)+smoothstep(1.2,0.,length(p-m))*.22;
    vec3 c=mix(vec3(.03,.05,.12),vec3(.08,.14,.32),smoothstep(.15,.75,f));
    c=mix(c,vec3(.25,.45,.95),smoothstep(.35,.95,length(q))*.55);
    c=mix(c,vec3(.55,.25,.75),pow(smoothstep(.55,1.,f),2.2)*.45);
    c=mix(c,vec3(.95,.75,.35),pow(smoothstep(.72,1.,f),3.5)*.35);
    c*=smoothstep(1.6,.4,length(p*.7));
    vec3 l=mix(vec3(.94,.96,1.),vec3(.83,.89,1.),smoothstep(.15,.75,f));
    l=mix(l,vec3(.75,.83,1.),smoothstep(.35,.95,length(q))*.5);
    l=mix(l,vec3(1.,.81,.9),pow(smoothstep(.5,1.,f),2.2)*.65);
    l=mix(l,vec3(1.,.93,.76),pow(smoothstep(.7,1.,f),3.5)*.55);
    l*=mix(.87,1.,smoothstep(1.9,.3,length(p*.7)));
    gl_FragColor=vec4(mix(c,l,uL),1.);
  }`});
 bgScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),bgMat));

 scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,.1,100);cam.position.z=6.2;

 /* particle field */
 const N=mobile?1800:5500,pos=new Float32Array(N*3),rnd=new Float32Array(N);
 for(let i=0;i<N;i++){pos[i*3]=(Math.random()-.5)*30;pos[i*3+1]=(Math.random()-.5)*18;pos[i*3+2]=Math.random()*16-11;rnd[i]=Math.random()}
 const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pos,3));pg.setAttribute('aR',new THREE.BufferAttribute(rnd,1));
 pMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:th>.5?THREE.NormalBlending:THREE.AdditiveBlending,uniforms:{uT:{value:0},uL:{value:th},uM:{value:new THREE.Vector2()},uPR:{value:R.getPixelRatio()}},
  vertexShader:`uniform float uT,uPR;uniform vec2 uM;attribute float aR;varying float vA;
  void main(){vec3 p=position;p.y+=sin(uT*.18+aR*6.28)*.3;p.x+=cos(uT*.14+aR*9.)*.22;vec2 d=p.xy-uM;p.xy+=normalize(d+1e-4)*smoothstep(2.4,0.,length(d))*1.15;
  vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=(1.4+aR*2.6)*(55./-mv.z)*uPR;vA=.22+.78*aR;}`,
  fragmentShader:`uniform float uL;varying float vA;void main(){float d=length(gl_PointCoord-.5);vec3 cd=mix(vec3(1.,.7,.35),vec3(.35,.7,1.),vA);vec3 cl=mix(vec3(.9,.3,.55),vec3(.3,.4,.95),vA);gl_FragColor=vec4(mix(cd,cl,uL),smoothstep(.5,0.,d)*vA*mix(1.,.6,uL));}`});
 scene.add(new THREE.Points(pg,pMat));

 /* rig = layout + float, girl = rotation */
 rig=new THREE.Group();rig.visible=false;scene.add(rig);
 const quadVS='varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
 auraMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uL:{value:th}},vertexShader:quadVS,
  fragmentShader:'varying vec2 vU;uniform float uL;void main(){vec2 p=vU-.5;float a=smoothstep(.5,0.,length(p*vec2(1.,1.06)));a=pow(a,1.7);float k=smoothstep(-.3,.4,p.x+p.y*.6);vec3 dk=mix(vec3(.95,.2,.45),vec3(.3,.45,1.),k);vec3 lt=mix(vec3(1.,.55,.75),vec3(.55,.65,1.),k);gl_FragColor=vec4(mix(dk,lt,uL),a*mix(.42,.6,uL));}'});
 aura=new THREE.Mesh(new THREE.PlaneGeometry(2.5,2.5),auraMat);aura.position.set(0,.02,-.6);rig.add(aura);
 contactMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uL:{value:th}},vertexShader:quadVS,
  fragmentShader:'varying vec2 vU;uniform float uL;void main(){float d=length((vU-.5)*2.);float a=smoothstep(1.,0.,d);a*=a;vec3 c=mix(vec3(0.),vec3(.3,.22,.6),uL);gl_FragColor=vec4(c,a*mix(.62,.3,uL));}'});
 contact=new THREE.Mesh(new THREE.PlaneGeometry(1.35,1.15),contactMat);contact.rotation.x=-Math.PI/2;contact.position.set(0,-.506,0);rig.add(contact);

 /* the model: baked texture, lit by the scene lights + fresnel rim + scan-in */
 const tex=new THREE.Texture();tex.flipY=false;tex.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());
 RU.uReveal={value:0};RU.uRim={value:1};RU.uRimA={value:new THREE.Color(1,.24,.43)};RU.uRimB={value:new THREE.Color(.3,.5,1)};RU.uEdge={value:new THREE.Color(1,.45,.7)};
 gMat=new THREE.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.03,roughness:.9,metalness:0,side:THREE.DoubleSide});
 gMat.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,RU);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying float vLY;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLY=position.y;');
  sh.fragmentShader=sh.fragmentShader
   .replace('#include <common>','#include <common>\nvarying float vLY;uniform float uReveal,uRim;uniform vec3 uRimA,uRimB,uEdge;')
   .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nfloat edgeY=mix(-.56,.6,uReveal);if(vLY>edgeY)discard;')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat fr=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.6);totalEmissiveRadiance+=mix(uRimA,uRimB,clamp(normal.x*.5+.5,0.,1.))*fr*uRim;totalEmissiveRadiance+=uEdge*(1.-smoothstep(0.,.07,edgeY-vLY))*(1.-step(.999,uReveal))*2.4;');
 };
 girl=new THREE.Mesh(buildGirlGeometry(),gMat);girl.frustumCulled=false;rig.add(girl);
 const img=new Image();img.onload=()=>{tex.image=img;tex.needsUpdate=true;IX.texOk=true;tryReveal()};img.src='/assets/girl.jpg';

 /* lights: dark = crimson / blue / gold / cyan (as before), light = soft daylight pastels */
 const DK=[[0xff3d6e,2.5,1.8,2.5,.6],[0x4f7cff,-2.8,-1.2,2.8,.65],[0xf5b942,0,2.5,-2.2,.55],[0x5eead4,1.5,-2,1.5,.22]];
 const LT=[[0xffd2e0,.42],[0xcad8ff,.42],[0xffeccb,.45],[0xdcfff7,.15]];
 DK.forEach((l,i)=>{const L=new THREE.PointLight(l[0],l[4],40);L.userData={b:new THREE.Vector3(l[1],l[2],l[3]),dc:new THREE.Color(l[0]),di:l[4],lc:new THREE.Color(LT[i][0]),li:LT[i][1],ph:i*1.7};scene.add(L);LIGHTS.push(L)});
 ambL=new THREE.AmbientLight(0xffffff,.4);scene.add(ambL);
 hemiL=new THREE.HemisphereLight(0x9fb4ff,0x2a1030,.35);scene.add(hemiL);
 ptLight=new THREE.PointLight(0xffe0b0,1.1,30);ptLight.position.set(0,0,2.6);scene.add(ptLight);

 /* 18+ sprite for the age gate, now sits behind her */
 const cv=document.createElement('canvas');cv.width=cv.height=512;const x=cv.getContext('2d');
 x.font='700 220px "Space Grotesk",Arial';x.textAlign='center';x.textBaseline='middle';
 x.shadowColor='#ff3d6e';x.shadowBlur=48;x.lineWidth=5;x.strokeStyle='#f5b942';x.strokeText('18+',256,265);
 x.fillStyle='rgba(255,230,200,.15)';x.fillText('18+',256,265);
 sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthTest:true,depthWrite:false}));
 sprite.position.set(0,.3,-1.8);scene.add(sprite);

 addEventListener('resize',onResize);
 raf=requestAnimationFrame(loop);
}
function onResize(){if(!R)return;R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();bgMat.uniforms.uR.value.set(innerWidth,innerHeight);moveInd()}

/* scan-in once the loader is gone and the texture is decoded */
function tryReveal(){if(!R||!girl||IX.started||!IX.gone||!IX.texOk)return;IX.started=true;
 if(reduce){IX.reveal=1;return}
 gsap.to(IX,{reveal:1,duration:2.4,ease:'power2.inOut',delay:.05})}

/* ---- model interaction: drag to turn, tap to spin, hover glow ---- */
const heroTarget=e=>{const t=e.target;return !!(t&&t.closest&&t.closest('.hero')&&!t.closest('.hc,.hint,button,a,input'))};
function overGirl(cx,cy){
 if(!rig||!rig.visible||!cam)return false;
 _v.copy(rig.position).project(cam);
 const sx=(_v.x*.5+.5)*innerWidth,sy=(-_v.y*.5+.5)*innerHeight,vh=2*Math.tan(cam.fov*Math.PI/360)*cam.position.z,r=rig.scale.x*.5/vh*innerHeight;
 const dx=(cx-sx)/(r*.8),dy=(cy-sy)/(r*.95);return dx*dx+dy*dy<1}
function markUsed(){if(IX.used)return;IX.used=true;const h=$('#hint');if(!h)return;
 if(reduce){h.hidden=true;return}gsap.to(h,{opacity:0,y:8,duration:.5,onComplete:()=>{h.hidden=true}})}
function tapSpin(e){
 markUsed();
 burst({getBoundingClientRect:()=>({left:e.clientX,top:e.clientY,width:0,height:0})});
 if(reduce||IX.spinning)return;IX.spinning=true;
 gsap.to(IX,{spin:Math.PI*2,duration:1.5,ease:'power3.inOut',onComplete:()=>{IX.spin=0;IX.spinning=false}})}
addEventListener('pointerdown',e=>{
 if(!R||gateMode||e.button>0||!heroTarget(e))return;
 IX.drag=true;IX.lx=e.clientX;IX.moved=0;IX.vyaw=0;IX.idle=0});
addEventListener('pointermove',e=>{
 if(!R)return;
 if(IX.drag){const dx=e.clientX-IX.lx;IX.lx=e.clientX;IX.moved+=Math.abs(dx);IX.yaw+=dx*.011;IX.vyaw=dx*.011;if(IX.moved>6)markUsed()}
 else if(!gateMode&&e.pointerType==='mouse'){const on=heroTarget(e)&&overGirl(e.clientX,e.clientY);IX.hoverT=on?1:0;cur.classList.toggle('big',on)}});
const endDrag=e=>{if(!IX.drag)return;IX.drag=false;IX.yaw=wrapPI(IX.yaw);if(IX.moved<6&&e.type==='pointerup'&&overGirl(e.clientX,e.clientY))tapSpin(e)};
addEventListener('pointerup',endDrag);addEventListener('pointercancel',endDrag);

function loop(now){
 raf=requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000||.016);last=now;clock.t+=dt;
 const sy=scrollY=window.scrollY;sv+=(Math.min(Math.abs(sy-(loop.ly||0))/40,1)-sv)*.08;loop.ly=sy;

 /* theme blend (0 dark .. 1 light) */
 const thT=theme==='light'?1:0;th+=(thT-th)*.09;if(Math.abs(thT-th)<.003)th=thT;
 const wantBlend=th>.5?THREE.NormalBlending:THREE.AdditiveBlending;if(pMat.blending!==wantBlend){pMat.blending=wantBlend;pMat.needsUpdate=true}
 bgMat.uniforms.uT.value=clock.t;bgMat.uniforms.uS.value=sv;bgMat.uniforms.uL.value=th;bgMat.uniforms.uM.value.lerp(new THREE.Vector2(mxp/innerWidth,1-myp/innerHeight),.06);
 pMat.uniforms.uT.value=clock.t;pMat.uniforms.uL.value=th;pMat.uniforms.uM.value.set(mx*2.6*cam.aspect,my*2.6);
 auraMat.uniforms.uL.value=th;contactMat.uniforms.uL.value=th;
 cam.position.x+=(mx*.55-cam.position.x)*.04;cam.position.y+=(my*.35-cam.position.y)*.04;cam.lookAt(0,0,0);

 /* responsive layout: right half on wide screens, above the glass panel on phones */
 const vh=2*Math.tan(cam.fov*Math.PI/360)*cam.position.z,vw=vh*cam.aspect,land=cam.aspect>1.1;
 let s,x,y;
 if(gateMode){s=land?Math.min(vh*.64,vw*.42):Math.min(vw*.95,vh*.31);x=0;y=land?vh*.06:vh*.2}
 else{s=land?Math.min(vh*.7,vw*.44):Math.min(vw*.98,vh*.4);x=land?vw*.235:0;y=land?vh*.02:vh*.15}
 const p=Math.min(1,Math.max(0,sy/(innerHeight*.85)));
 y+=p*vh*.35;
 if(!loop.init){loop.init=1;loop.x=x;loop.y=y;loop.s=s}
 loop.x+=(x-loop.x)*.07;loop.y+=(y-loop.y)*.09;loop.s+=(s-loop.s)*.07;
 rig.position.set(loop.x,loop.y+Math.sin(clock.t*.9)*.025*loop.s,0);rig.scale.setScalar(loop.s);
 rig.visible=IX.started&&p<.995;

 /* turn: drag + inertia + spring back, pointer parallax, idle sway */
 IX.hover+=(IX.hoverT-IX.hover)*.1;
 if(!IX.drag){IX.yaw+=IX.vyaw;IX.vyaw*=.93;if(Math.abs(IX.vyaw)<.0008){IX.idle+=dt;if(IX.idle>1.4)IX.yaw+=(0-IX.yaw)*.025}else IX.idle=0}
 girl.rotation.y=IX.yaw+IX.spin+mx*.38+Math.sin(clock.t*.4)*.1;
 girl.rotation.x=-my*.05;
 girl.scale.setScalar(1+Math.sin(clock.t*1.5)*.004);
 aura.scale.setScalar(1+Math.sin(clock.t*.8)*.035);

 /* lights follow the same theme blend, orbit gently, one follows the pointer */
 const sc=loop.s/2.7;
 LIGHTS.forEach(L=>{const u=L.userData,a=Math.sin(clock.t*.25+u.ph)*.35,ca=Math.cos(a),sa=Math.sin(a);
  L.position.set(rig.position.x+(u.b.x*ca+u.b.z*sa)*sc,rig.position.y+u.b.y*sc,(-u.b.x*sa+u.b.z*ca)*sc);
  L.color.copy(u.dc).lerp(u.lc,th);L.intensity=(u.di+(u.li-u.di)*th)});
 ambL.intensity=.18+.24*th;hemiL.intensity=.16+.1*th;
 ptLight.position.x+=(rig.position.x*.4+mx*vw*.4-ptLight.position.x)*.1;ptLight.position.y+=(my*vh*.4-ptLight.position.y)*.1;
 ptLight.intensity=(.2+IX.hover*.06)*(1-.3*th);

 /* model shader values */
 RU.uReveal.value=IX.reveal*(1-p);
 RU.uRim.value=(.5-.22*th)+IX.hover*.08+(IX.spinning?.12:0);
 RU.uRimA.value.setRGB(1,.24+.24*th,.43+.22*th);RU.uRimB.value.setRGB(.3+.15*th,.5+.05*th,1);
 gMat.emissiveIntensity=.03+.02*th;

 /* gate sprite */
 sprite.material.opacity+=((gateMode?1:0)-sprite.material.opacity)*.08;sprite.visible=sprite.material.opacity>.01;
 sprite.material.color.setRGB(1-.2*th,1-.55*th,1-.25*th);
 sprite.position.set(rig.position.x,rig.position.y+.1*sc,-1.8);sprite.scale.setScalar(2.9*sc*1.1);

 /* only draw when it can be seen: nothing while the player/modal cover the page, fewer frames when scrolled past the hero or on weak devices */
 const covered=!player.hidden||!modal.hidden;
 loop.n=(loop.n||0)+1;
 const every=covered?0:(p>.995?(LITE?3:2):(LITE?2:1));
 if(every&&loop.n%every===0){R.clear();R.render(bgScene,bgCam);R.clearDepth();R.render(scene,cam)}
 if(!player.hidden)playerTick(dt);
 trailTick();
}

document.addEventListener('visibilitychange',()=>{if(!R)return;if(document.hidden){cancelAnimationFrame(raf);if(P.playing)setPlay(false)}else{last=performance.now();raf=requestAnimationFrame(loop)}});
addEventListener('pagehide',()=>{if(!R)return;cancelAnimationFrame(raf);[scene,bgScene].forEach(s=>s.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose()}}));R.dispose()});

/* ---------- live feed ---------- */
let feedPage=0,feedPages=1;
const KIND={t:'tags',c:'categories'};
/* server sends a slim post: {id,t,i(thumb),l(large),v[],p[],pt[],c[],g[],m:[[k,id,name]]} */
function mapPost(s,i){
  const m=(s.m||[]).map(a=>({k:KIND[a[0]],id:a[1],name:a[2]}));
  return{
    id:i,wpId:s.id,link:'',categories:s.c||[],tags:s.g||[],
    t:s.t||'Untitled',g:m.length?m.slice(0,3).map(x=>x.name):['Video'],
    r:(7+(i*7)%22/10).toFixed(1),sec:0,h:(i*47+170)%360,p:5+(i*37)%88,
    img:s.i||'',imgL:s.l||s.i||'',src:(s.v&&s.v[0])||null,videos:s.v||[],
    photos:s.p||[],photosT:s.pt||[],feed:true,terms:m
  };
}
async function fetchFeed(n,base){
  let j=null;
  if(n===1&&window.__feed){try{j=await window.__feed}catch(e){}window.__feed=null}   // request started in <head>
  if(!j){const res=await fetch(FEED_URL+'?page='+n+'&per=24');if(!res.ok)throw new Error(res.status);j=await res.json()}
  feedPages=j.pages||1;feedPage=n;
  return(j.items||[]).map((p,i)=>mapPost(p,base+i));
}
const moreBtn=$('#more');
function syncMore(){moreBtn.hidden=!!(cat||qNow())||!(liveUrl(FEED_URL)&&feedPage&&feedPage<feedPages)}
async function loadFeed(){if(!liveUrl(FEED_URL))return;
 try{const items=await fetchFeed(1,0);if(items.length<13)throw new Error('short feed');T.length=0;T.push(...items);fillRows();$('#nr').classList.add('wrapall');$('#nr h3').textContent='All videos';$('#ht').textContent=T[0].t;splitTitle();syncMore();setDur(T[0]);probeDurations(items);toast('Live feed loaded');buildChips([]);loadCategories()}
 catch(e){toast('Feed failed, showing demo titles')}}
moreBtn.onclick=async()=>{moreBtn.disabled=true;try{const r=await loadMoreFeed();if(r){fillRows();rowsDirty=false;toast(r.fresh.length+' more videos')}}catch(e){toast('Could not load more videos')}moreBtn.disabled=false;syncMore()};

/* ---------- age gate + intro ---------- */
const gate=$('#gate'),app=$('#app');
function splitTitle(){const h=$('#ht'),words=h.textContent.split(' ');h.innerHTML=words.map(w=>`<span class="w">${[...w].map(ch=>`<span class="c">${ch}</span>`).join('')}</span>`).join(' ');h.setAttribute('aria-label',words.join(' '))}
splitTitle();
function enter(){gateMode=false;gate.hidden=true;app.classList.remove('locked');app.inert=false;moveInd();
 if(!reduce){gsap.from('.hc h2 .c',{yPercent:110,rotate:5,stagger:.035,duration:.85,ease:'power4.out',delay:.15,clearProps:'transform'});gsap.from('.hc .tags,.hc .meta,.hc .d,.hc .hb',{y:22,opacity:0,stagger:.1,delay:.5,duration:.65,clearProps:'transform,opacity'})}}
function showGate(){gate.hidden=false;if(!reduce)gsap.from('.gcard',{y:50,opacity:0,duration:.85,ease:'power3.out'});$('#dob').max=new Date().toISOString().slice(0,10);$('#dob').focus()}
$('#gin').onclick=()=>{const v=$('#dob').value,err=$('#gerr');if(!v){err.textContent='Enter your date of birth to continue.';return}
 const b=new Date(v),n=new Date();let a=n.getFullYear()-b.getFullYear();if(n<new Date(n.getFullYear(),b.getMonth(),b.getDate()))a--;
 if(isNaN(a)||b>n){err.textContent='That date is not valid.';return}
 if(a<18){err.textContent='You must be 18 or older to enter.';return}
 store.set('nn_age','1');enter()};
$('#gout').onclick=()=>{location.href='https://www.google.com'};
$('#dob').addEventListener('keydown',e=>{if(e.key==='Enter')$('#gin').click()});
(function boot(){loadFeed();
 if(document.readyState==='complete')setTimeout(loadGL,60);else addEventListener('load',()=>setTimeout(loadGL,60));
 const done=()=>{gsap.to('#loader',{opacity:0,duration:.65,onComplete:()=>{$('#loader').remove();IX.gone=true;tryReveal();store.get('nn_age')==='1'?enter():showGate()}})};
 if(reduce){setTimeout(done,250);return}
 gsap.from('.lg span',{y:36,opacity:0,stagger:.22,duration:.95,ease:'power4.out'});setTimeout(done,800)})();