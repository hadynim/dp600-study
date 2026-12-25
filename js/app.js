const app=document.getElementById('app'),cache={};let PATHS=[],onKey=null;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const EXAM_PAGE='https://learn.microsoft.com/en-us/credentials/certifications/fabric-analytics-engineer-associate/?practice-assessment-type=certification';
const BANK='https://www.secexams.com/exams/Microsoft/dp-600/view/';
const days=(pre,rs)=>Array.from({length:15},(_,k)=>{const r=rs[k%3];return{id:`${pre}-day-${k+1}`,day:k+1,from:r[0],to:r[1]}});
const PRACTICE=days('practice',[[1,37],[38,74],[75,111]]),PS_PRACTICE=days('ps-practice',[[1,20],[21,40],[41,60]]);
const anim=(e,k,d)=>calm?Promise.resolve():e.animate(k,{duration:d,easing:'cubic-bezier(.2,.8,.2,1)',fill:'forwards'}).finished;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const link=(h,c,x)=>{const a=el('a',c,x);a.href=h;return a};
const btn=(x,f,c='btn')=>{const b=el('button',c,x);b.type='button';b.onclick=f;return b};
const backBtn=(h,label)=>{const a=link(h,'icon-btn back');a.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';a.setAttribute('aria-label',label);return a};
const rise=(n,k=0)=>{n.classList.add('rise');n.style.animationDelay=`${k*70}ms`;return n};
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const isDone=id=>!!store.get('done',{})[id];
const setDone=(id,v)=>{const d=store.get('done',{});if(v)d[id]=1;else delete d[id];store.set('done',d)};
const load=async u=>{if(!cache[u]){const r=await fetch(u);if(!r.ok)throw new Error(u);cache[u]=await r.json()}return cache[u]};
const content=id=>load(`data/modules/${id}.json`).catch(()=>null);
const findMod=id=>{for(const p of PATHS){const m=p.modules.find(x=>x.id===id);if(m)return{p,m}}};
const page=(...n)=>{const w=el('div','wrap');w.append(...n);app.append(w)};

// ---- glossary: technical words become clickable
let GLOSS=[],TERM_RE=null;const TERM=new Map(),pop=el('div','pop');let popOwner=null,pinned=false,popT;
pop.id='gloss-pop';pop.setAttribute('role','status');pop.hidden=true;document.body.append(pop);
async function loadGloss(){
  if(TERM_RE)return;
  GLOSS=await load('data/glossary.json').catch(()=>[]);if(!GLOSS.length)return;
  const keys=[];
  GLOSS.forEach(g=>[g.t,...(g.a||[])].forEach(k=>{const cs=k[0]==='='||/^[A-Z_ ]+s?$/.test(k),w=k.replace(/^=/,'').replace(/\(\)$/,'');
    TERM.set(w.toLowerCase(),{g,cs,w});keys.push(w)}));
  const esc=x=>x.replace(/[.*+?^${}()|[\]\\\/]/g,'\\$&').replace(/ /g,'\\s+');
  TERM_RE=new RegExp(`(?<![\\w.])(?:${keys.sort((a,b)=>b.length-a.length).map(esc).join('|')})(?:s)?(?![\\w])`,'gi')}
function findTerm(m){
  const k=m.replace(/\s+/g,' '),hit=TERM.get(k.toLowerCase())||TERM.get(k.toLowerCase().replace(/s$/,''));
  return hit&&(!hit.cs||k===hit.w||k===hit.w+'s')?hit.g:null}
function glossify(root,seen=new Set()){
  if(!TERM_RE)return root;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];
  while(w.nextNode())if(!w.currentNode.parentElement?.closest('a,button,select,.term'))nodes.push(w.currentNode);
  nodes.forEach(n=>{const t=n.data,out=[];let at=0;
    for(const m of t.matchAll(TERM_RE)){const g=findTerm(m[0]);if(!g||seen.has(g.t))continue;seen.add(g.t);
      const sp=el('span','term',m[0]);sp.dataset.term=g.t;sp.tabIndex=0;sp.setAttribute('role','button');
      out.push(t.slice(at,m.index),sp);at=m.index+m[0].length}
    if(out.length)n.replaceWith(...out,t.slice(at))});
  return root}
function hidePop(){clearTimeout(popT);pop.hidden=true;popOwner=null;pinned=false}
function showPop(t,pin){
  const g=GLOSS.find(x=>x.t===t.dataset.term);if(!g)return;
  clearTimeout(popT);pinned=pin;const inside=pop.contains(t);
  const d=el('p','',g.d);glossify(d,new Set([g.t]));
  pop.replaceChildren(el('strong','',g.t),d,el('span','tag',g.x?'Not in the exam outline. Just know the idea.':g.g));
  pop.hidden=false;if(inside&&popOwner)return;
  popOwner=t;const r=t.getBoundingClientRect(),b=pop.getBoundingClientRect();
  pop.style.left=`${Math.max(12,Math.min(r.left,document.documentElement.clientWidth-b.width-12))}px`;
  const below=r.bottom+8;pop.style.top=`${below+b.height>innerHeight-8?Math.max(8,r.top-b.height-8):below}px`}
document.addEventListener('click',e=>{const t=e.target.closest?.('.term');
  if(t){e.stopPropagation();e.preventDefault();if(t===popOwner&&pinned)hidePop();else showPop(t,true)}
  else if(!pop.contains(e.target))hidePop()},true);
document.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse'||pinned)return;
  const t=e.target.closest?.('.term');clearTimeout(popT);
  if(t&&!pop.contains(t))popT=setTimeout(()=>showPop(t,false),180);
  else if(!pop.contains(e.target)&&!pop.hidden)popT=setTimeout(hidePop,250)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')return hidePop();
  const t=e.target.closest?.('.term');if(t&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();showPop(t,true)}},true);
addEventListener('scroll',()=>{if(!pop.hidden)hidePop()},{passive:true});

function glossaryView(){
  const inp=el('input','search'),list=el('div','stack'),n=el('p','muted','');
  inp.type='search';inp.placeholder='Search a word';inp.setAttribute('aria-label','Search the glossary');
  const draw=()=>{const q=inp.value.trim().toLowerCase(),hit=GLOSS.filter(g=>!q||[g.t,...(g.a||[]),g.d].some(x=>x.toLowerCase().includes(q)));
    n.textContent=`${hit.length} words`;
    list.replaceChildren(...[...new Set(hit.map(g=>g.g))].map(k=>{const c=el('div','tile sect'),dl=el('dl','cheat');
      hit.filter(g=>g.g===k).forEach(g=>dl.append(el('dt','',g.t),el('dd','',g.d)));c.append(el('h2','',k),dl);return c}))};
  inp.oninput=draw;draw();page(backBtn('#/','Back'),el('h1','','Glossary'),inp,n,list)}

async function route(){
  onKey=null;hidePop();app.replaceChildren();window.scrollTo(0,0);
  const [,pg,id,sub]=location.hash.split('/');
  try{if(!PATHS.length)PATHS=await load('data/paths.json')}
  catch{page(el('p','',"Couldn't load data/paths.json. Serve the folder over http (for example: python -m http.server) instead of opening the file directly."));return}
  await loadGloss();
  if(pg==='glossary')return glossaryView();
  if(pg==='practice')return practiceView();
  if(pg==='mistakes'){const M=Object.values(store.get('mistakes',{}));
    if(M.length)return quizView('Mistakes deck','#/',M);
    page(backBtn('#/','Back'),el('h1','','Mistakes deck'),el('p','muted','Nothing to review. Questions you answer wrong in any quiz or exam appear here, and leave when you get them right.'));return}
  if(pg==='sprint'||pg==='cheats'){const D=await load(`data/${pg}.json`).catch(()=>null),t=pg==='sprint'?'7-day sprint':'Cheat sheets';
    if(!D){page(backBtn('#/','Back'),el('h1','',t),el('p','muted',`Couldn't load data/${pg}.json.`));return}
    const d=D.find(x=>x.id===id);
    if(pg==='sprint')return d?planDayView(d,'#/sprint'):planView(D,'#/sprint',t,'Plan for about 8 hours a day. A quiz below 70% means: open that module on Microsoft Learn, read it, then retry.');
    return d?cheatView(d):cheatsView(D)}
  if(pg==='bank'){const B=await load('data/exams.json').catch(()=>null);
    if(!B){page(backBtn('#/practice','Back'),el('h1','','Question bank 2'),el('p','muted',"Couldn't load data/exams.json."));return}
    const e=B.exams.find(x=>x.id===id);
    return e?quizView(e.title,'#/bank',e.questions,(score,total,full)=>{if(!full)return;
      const h=store.get('scores',{}),runs=h[e.id]||[];runs.unshift({d:Date.now(),s:score,t:total});
      h[e.id]=runs.slice(0,8);store.set('scores',h);setDone(e.id,true)}):bankView(B)}
  if(pg==='ps'){const S=await load('data/pluralsight.json').catch(()=>null);
    if(!S){page(backBtn('#/','Back'),el('h1','','Pluralsight'),el('p','muted',"Couldn't load data/pluralsight.json."));return}
    if(id==='practice')return psPracticeView(S);
    const c=S.courses.find(x=>x.id===id);return c?psCourseView(S,c):psView(S)}
  if(pg==='plan'){const P=await load('data/plan.json').catch(()=>null);
    if(!P){page(backBtn('#/','Back'),el('h1','','Daily bonus tasks'),el('p','muted',"Couldn't load data/plan.json."));return}
    const d=P.find(x=>x.id===id);return d?planDayView(d):planView(P)}
  if(pg==='labs'){const L=await load('data/labs.json').catch(()=>null);
    if(!L){page(backBtn('#/','Back'),el('h1','','Hands-on labs'),el('p','muted',"Couldn't load data/labs.json."));return}
    const g=L.find(x=>x.id===id);return g?labGroupView(g):labsView(L)}
  const path=PATHS.find(p=>p.id===id);
  if(pg==='path'&&path)return pathView(path);
  const f=pg==='module'&&findMod(id);
  if(f){
    const d=await content(id);
    if(sub==='flashcards'&&d?.flashcards?.length)return flashView(f.m,d.flashcards);
    if(sub==='quiz'&&d?.quiz?.length)return quizView(f.m.title,`#/module/${id}`,d.quiz);
    return moduleView(f.p,f.m,d);
  }
  home(await load('data/labs.json').catch(()=>null),await load('data/plan.json').catch(()=>null),
    await load('data/pluralsight.json').catch(()=>null),await load('data/exams.json').catch(()=>null),
    await load('data/sprint.json').catch(()=>null));
}

function sprintCard(D){
  const c=el('div','tile sprint'),a=el('div','actions'),items=D.flatMap(d=>d.sections.flatMap(s=>s.items));
  const next=D.find(d=>d.sections.some(s=>s.items.some(i=>!isDone(i.id)))),n=Object.keys(store.get('mistakes',{})).length;
  a.append(link(next?`#/sprint/${next.id}`:'#/sprint','btn small',next?'Continue':'Open'),link('#/sprint','btn small ghost','All days'),
    link('#/cheats','btn small ghost','Cheat sheets'),link('#/glossary','btn small ghost','Glossary'),link('#/mistakes','btn small ghost',`Mistakes (${n})`));
  c.append(el('span','tag','7-day sprint'),el('h2','',next?next.title:'Sprint complete'),prog(items.filter(i=>isDone(i.id)).length,items.length),a);
  return rise(c)}

function home(L,P,S,B,D){
  const rest=[],every=ids=>!!ids.length&&ids.every(isDone);
  if(L){const ids=L.flatMap(x=>x.items).map(i=>i.id);rest.push({title:'Hands-on labs',href:'#/labs',ids,units:ids.map(isDone)})}
  if(P)rest.push({title:'Daily bonus tasks',href:'#/plan',ids:P.flatMap(d=>d.sections.flatMap(s=>s.items)).map(i=>i.id),
    units:P.map(d=>every(d.sections.flatMap(s=>s.items).map(i=>i.id)))});
  rest.push({title:'Exam Practice Questions',href:'#/practice',ids:PRACTICE.map(x=>x.id),units:PRACTICE.map(x=>isDone(x.id))});
  if(S)rest.push({title:'Pluralsight',href:'#/ps',ids:[...S.courses.flatMap(c=>c.items),...PS_PRACTICE].map(x=>x.id),
    units:[...S.courses.map(c=>every(c.items.map(i=>i.id))),...PS_PRACTICE.map(x=>isDone(x.id))]});
  const mods=PATHS.flatMap(p=>p.modules.map(m=>m.id));
  const bank=B?[{title:'Question bank 2',href:'#/bank',ids:B.exams.map(e=>e.id),units:B.exams.map(e=>isDone(e.id))}]:[];
  const secs=[{title:'Learning path modules',ids:mods,units:mods.map(isDone)},...rest,...bank];
  const g=el('div','grid'),tile=(s,k)=>{const a=rise(link(s.href,'tile'),k);
    a.append(el('h2','',s.title),prog(s.ids.filter(isDone).length,s.ids.length));g.append(a)};
  PATHS.forEach((p,k)=>tile({title:p.title,href:`#/path/${p.id}`,ids:p.modules.map(m=>m.id)},k));
  rest.forEach((s,k)=>tile(s,PATHS.length+k));
  const ext=link(EXAM_PAGE,'','Open the exam page on Microsoft Learn');ext.target='_blank';ext.rel='noopener';
  page(el('h1','','DP-600 learning paths'),el('p','muted','Choose a learning path, then a module.'),ext,...(D?[sprintCard(D)]:[]),summary(secs),g);
}

function pace(secs){
  const c=el('div','pace'),hd=el('div','phead'),list=el('div','plist'),hint=el('p','muted',''),lab=el('label','plab');
  const inp=el('input');inp.type='number';inp.min='1';inp.step='1';inp.className='days';inp.placeholder='30';
  inp.setAttribute('aria-label','Days left to the deadline');
  const step=d=>{const v=Math.max(1,(Math.floor(+inp.value)||0)+d);inp.value=v;store.set('daysLeft',String(v));draw()};
  const mn=btn('\u2212',()=>step(-1),'daystep'),px=btn('+',()=>step(1),'daystep');
  mn.setAttribute('aria-label','One day fewer');px.setAttribute('aria-label','One day more');
  lab.append(mn,inp,px,el('span','','days left'));
  hd.append(el('h3','','Daily pace'),lab);
  const row=(title,left,d,cls='')=>{const r=el('div','prow'+cls+(left?'':' ok'));
    r.append(el('span','k',title),el('span','rest',left?`${left} left`:''),el('span','v',left?`${Math.ceil(left/d)} / day`:'Done \u2713'));
    return r};
  const draw=()=>{
    const d=Math.floor(+inp.value)||0;list.replaceChildren();
    if(d<1){hint.textContent='Type the days left to your exam to see what you must finish each day.';hint.hidden=false;return}
    hint.hidden=true;
    let rem=0;
    secs.forEach(s=>{const left=s.units.filter(x=>!x).length;rem+=left;list.append(row(s.title,left,d))});
    list.append(row('All sections',rem,d,' total'));
  };
  inp.oninput=()=>{store.set('daysLeft',inp.value);draw()};
  inp.value=store.get('daysLeft','')||'';
  draw();c.append(hd,hint,list);return c;
}

function summary(secs){
  const done=secs.reduce((a,s)=>a+s.units.filter(Boolean).length,0),total=secs.reduce((a,s)=>a+s.units.length,0);
  const c=el('div','tile summary'),h=el('h2'),hd=el('button','sumhead'),st=el('div','stats'),cw=el('div','collapse'),in_=el('div');
  hd.type='button';cw.id='summary-body';hd.setAttribute('aria-controls','summary-body');
  hd.append(document.createTextNode('Overall progress'),el('span','tag',`${done} of ${total} done \u00B7 ${total-done} left`));
  hd.insertAdjacentHTML('beforeend','<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>');
  h.append(hd);
  secs.forEach(s=>{const n=s.units.filter(Boolean).length,t=s.units.length,c2='stat'+(t&&n===t?' full':''),a=s.href?link(s.href,c2):el('div',c2);
    a.append(el('span','k',s.title),el('span','v',`${n}/${t}`),prog(n,t),el('span','rest',t-n?`${t-n} left`:'Complete \u2713'));
    st.append(a)});
  in_.append(st,pace(secs));cw.append(in_);c.append(h,prog(done,total),cw);
  const open=v=>{c.dataset.open=v;hd.setAttribute('aria-expanded',v);store.set('sumOpen',v)};
  hd.onclick=()=>open(c.dataset.open!=='true');
  open(store.get('sumOpen',true)!==false);
  return rise(c);
}

function pathView(p){
  const g=el('div','grid');
  p.modules.forEach((m,k)=>{const c=rise(el('div','tile'+(isDone(m.id)?' done':'')),k),a=el('div','actions');
    a.append(link(`#/module/${m.id}`,'btn small','Study'));if(m.url)a.append(extBtn(m.url,'Microsoft Learn','btn small ghost'));
    c.append(el('span','tag',`Module ${k+1}`),el('h2','',m.title),a);g.append(c)});
  page(backBtn('#/','Back to learning paths'),el('h1','',p.title),...(p.url?[topActs(extBtn(p.url,'Open the path on Microsoft Learn'))]:[]),g);
}

const prog=(n,t)=>{const pr=el('div','prog'),ps=el('span');ps.style.width=`${t?n/t*100:0}%`;pr.append(ps);return pr};

function labsView(L){
  const g=el('div','grid');
  L.forEach((x,k)=>{const a=rise(link(`#/labs/${x.id}`,'tile'),k);
    a.append(el('h2','',x.title),prog(x.items.filter(i=>isDone(i.id)).length,x.items.length));g.append(a)});
  page(backBtn('#/','Back to learning paths'),el('h1','','Hands-on labs'),g);
}

function labGroupView(g){
  const grid=el('div','grid');
  g.items.forEach((l,k)=>{
    const c=rise(el('div','tile'),Math.min(k,8)),acts=el('div','actions');
    const dn=btn('',()=>{setDone(l.id,!isDone(l.id));paint()},'btn small ghost');
    const paint=()=>{const v=isDone(l.id);c.classList.toggle('done',v);dn.textContent=v?'Done \u2713':'Mark as done'};
    const go=link(l.url,'btn small','Open lab');go.target='_blank';go.rel='noopener';
    acts.append(dn,go);c.append(el('span','tag',`Lab ${k+1}`),el('h2','',l.title),acts);
    paint();grid.append(c)});
  page(backBtn('#/labs','Back to hands-on labs'),el('h1','',g.title),grid);
}

const rich=(t,parent)=>{t.split('`').forEach((s,i)=>{if(s)parent.append(i%2?el('code','',s):document.createTextNode(s))});return parent};
const dayStats=d=>{const it=d.sections.flatMap(s=>s.items);return[it.filter(x=>isDone(x.id)).length,it.length]};

function planView(P,base='#/plan',title='Daily bonus tasks',note='\u26A0\uFE0F = highest risk. \uD83D\uDDA5\uFE0F = needs your Windows VM.'){
  const g=el('div','grid');
  P.forEach((d,k)=>{const[n,t]=dayStats(d);const a=rise(link(`${base}/${d.id}`,'tile'+(t&&n===t?' done':'')),Math.min(k,8));
    a.append(el('h2','',d.title),prog(n,t));g.append(a)});
  page(backBtn('#/','Back to learning paths'),el('h1','',title),el('p','muted',note),g);
}

function checklist(s,k){
    const c=rise(el('div','tile sect'),k),cnt=el('span','tag'),list=el('div','checklist'),hd=el('div','shead');
    const upd=()=>{cnt.textContent=`${s.items.filter(x=>isDone(x.id)).length} of ${s.items.length}`};
    s.items.forEach(x=>{
      const row=el('div','item'),cb=el('button','cb');cb.type='button';cb.setAttribute('role','checkbox');cb.setAttribute('aria-label',x.text);
      const txt=x.url?link(x.url,'txt'):el('span','txt');
      if(x.url&&!x.url.startsWith('#')){txt.target='_blank';txt.rel='noopener'}
      rich(x.text,txt);
      const paint=()=>{const v=isDone(x.id);cb.classList.toggle('on',v);cb.setAttribute('aria-checked',v);row.classList.toggle('done',v)};
      cb.onclick=()=>{setDone(x.id,!isDone(x.id));paint();upd()};
      paint();row.append(cb,txt);list.append(row)});
    hd.append(el('h2','',s.title),cnt);upd();c.append(hd,list);return c}

function planDayView(d,base='#/plan'){
  const stack=el('div','stack');
  d.sections.forEach((s,k)=>stack.append(checklist(s,k)));
  page(backBtn(base,'Back to all days'),el('h1','',d.title),stack);
}

function cheatsView(D){
  const g=el('div','grid');
  D.forEach((c,k)=>{const a=rise(link(`#/cheats/${c.id}`,'tile'),k);a.append(el('h2','',c.title),el('p','muted',c.sections.map(s=>s.title).join(' \u00B7 ')));g.append(a)});
  page(backBtn('#/','Back'),el('h1','','Cheat sheets'),el('p','muted','Cover the right column and say it aloud. That is how it sticks.'),g);
}

function cheatView(c){
  const stack=el('div','stack');
  c.sections.forEach((s,k)=>{const t=rise(el('div','tile sect'),k);t.append(el('h2','',s.title));
    if(s.code)t.append(el('pre','code',s.code));
    else{const dl=el('dl','cheat');s.rows.forEach(([a,b])=>dl.append(glossify(rich(a,el('dt'))),glossify(rich(b,el('dd')))));t.append(dl)}
    stack.append(t)});
  page(backBtn('#/cheats','Back to cheat sheets'),el('h1','',c.title),glossify(el('p','muted',c.intro)),stack);
}

const extBtn=(h,x,c='btn')=>{const a=link(h,c,x);a.target='_blank';a.rel='noopener';return a};
const topActs=(...b)=>{const a=el('div','actions');a.style.justifyContent='flex-start';a.append(...b);return a};
function dayGrid(D){
  const g=el('div','grid');
  D.forEach((x,k)=>{
    const c=rise(el('div','tile'),Math.min(k,8)),a=el('div','actions');
    const dn=btn('',()=>{setDone(x.id,!isDone(x.id));paint()},'btn small ghost');
    const paint=()=>{const v=isDone(x.id);c.classList.toggle('done',v);dn.textContent=v?'Done \u2713':'Mark as done'};
    a.append(dn);c.append(el('span','tag',`Day ${x.day}`),el('h2','',`Questions ${x.from} - ${x.to}`),a);paint();g.append(c)});
  return g;
}

function psView(S){
  const g=el('div','grid');
  S.courses.forEach((c,k)=>{const n=c.items.filter(x=>isDone(x.id)).length;
    const a=rise(link(`#/ps/${c.id}`,'tile'+(n===c.items.length?' done':'')),k);
    a.append(el('span','tag',`Course ${k+1}`),el('h2','',c.title),prog(n,c.items.length));g.append(a)});
  {const n=PS_PRACTICE.filter(x=>isDone(x.id)).length,a=rise(link('#/ps/practice','tile'+(n===PS_PRACTICE.length?' done':'')),S.courses.length);
    a.append(el('span','tag','Exam'),el('h2','','Practice exam'),prog(n,PS_PRACTICE.length));g.append(a)}
  page(backBtn('#/','Back to learning paths'),el('h1','',S.title),topActs(extBtn(S.url,'Open the path on Pluralsight')),g);
}

function psCourseView(S,c){
  const stack=el('div','stack');stack.append(checklist({title:'Sections',items:c.items},0));
  page(backBtn('#/ps','Back to Pluralsight'),el('h1','',c.title),
    topActs(extBtn(c.url,'Open course'),extBtn(S.url,'Open path','btn ghost')),stack);
}

function psPracticeView(S){
  page(backBtn('#/ps','Back to Pluralsight'),el('h1','','Practice exam'),
    el('p','muted','Work through the practice exam in 3-day cycles of 20 questions: 1-20, 21-40, then 41-60.'),
    topActs(extBtn(S.url,'Open the path on Pluralsight')),dayGrid(PS_PRACTICE));
}

function practiceView(){
  page(backBtn('#/','Back to learning paths'),el('h1','','Exam Practice Questions'),el('p','muted','Work through the bank in 3-day cycles. Each day covers one third of the 111 questions.'),
    topActs(extBtn(BANK,'Question bank 1'),link('#/bank','btn ghost','Question bank 2')),dayGrid(PRACTICE));
}

const fmtDay=t=>new Date(t).toLocaleDateString(undefined,{day:'numeric',month:'short'});
function bankView(B){
  const g=el('div','grid'),hist=store.get('scores',{});
  B.exams.forEach((e,k)=>{
    const c=rise(el('div','tile'),k),acts=el('div','actions'),n=e.questions.length,runs=hist[e.id]||[];
    c.append(el('span','tag',`Exam ${k+1}`),el('h2','',e.title),el('p','muted',`${n} questions`));
    if(runs.length){
      const best=Math.max(...runs.map(r=>r.s));
      c.append(prog(best,n),el('p','muted',`Best ${best}/${n} (${Math.round(best/n*100)}%) \u00B7 ${runs.length} attempt${runs.length>1?'s':''}`));
      const list=el('div','runs');
      runs.slice(0,5).forEach(r=>{const row=el('div','run');
        row.append(el('span','k',fmtDay(r.d)),el('span','v',`${r.s}/${r.t}`));list.append(row)});
      c.append(list)}
    const dn=btn('',()=>{setDone(e.id,!isDone(e.id));paint()},'btn small ghost');
    const paint=()=>{const v=isDone(e.id);c.classList.toggle('done',v);dn.textContent=v?'Done \u2713':'Mark as done'};
    acts.append(link(`#/bank/${e.id}`,'btn small',runs.length?'Retake exam':'Start exam'),dn);
    c.append(acts);paint();g.append(c)});
  page(backBtn('#/practice','Back to exam practice questions'),el('h1','',B.title),
    el('p','muted','Practice exams with answers and explanations. Exam 3 is the hardest and covers gaps in the first two. Finishing an exam records your score and marks it done.'),g);
}

function moduleView(p,m,d){
  const opt=(key,label,unit,n,k)=>{
    const a=n?link(`#/module/${m.id}/${key}`,'tile'):el('div','tile soon');
    a.append(el('h2','',label),el('p','muted',n?`${n} ${unit}`:'Coming soon'));return rise(a,k)};
  const g=el('div','grid');
  g.append(opt('quiz','Quiz','questions',d?.quiz?.length||0,0),opt('flashcards','Flashcards','cards',d?.flashcards?.length||0,1));
  const dn=el('button');dn.type='button';
  const paint=()=>{const v=isDone(m.id);dn.className=v?'btn':'btn ghost';dn.textContent=v?'Done \u2713':'Mark as done'};
  dn.onclick=()=>{setDone(m.id,!isDone(m.id));paint()};paint();
  const a=el('div','actions');a.style.justifyContent='flex-start';a.append(dn);
  page(backBtn(`#/path/${p.id}`,`Back to ${p.title}`),el('h1','',m.title),...(m.url?[topActs(extBtn(m.url,'Open the module on Microsoft Learn'))]:[]),g,...(d?.quiz?.length&&d?.flashcards?.length?[a]:[]));
}

function flashView(m,cards){
  let i=0,flipped=false,busy=false;const order=cards.map((_,k)=>k);
  const scene=el('div','scene'),fl=el('div','flipper'),fr=el('span','face front'),bk=el('span','face back'),info=el('p','muted center');
  fl.tabIndex=0;fl.setAttribute('role','group');fl.setAttribute('aria-label','Flashcard, press Enter to flip');fl.append(fr,bk);scene.append(fl);
  const draw=()=>{const c=cards[order[i]];fr.replaceChildren(glossify(el('span','',c.q)));bk.replaceChildren(glossify(el('span','',c.a)));sides();info.textContent=`Card ${i+1} of ${cards.length}. Tap the card to flip it. Tap an underlined word to see what it means.`};
  const sides=()=>{fr.inert=flipped;bk.inert=!flipped};
  const flipIt=()=>{flipped=!flipped;fl.classList.toggle('flipped',flipped);sides();hidePop()};
  const swap=async(d,change)=>{
    if(busy)return;busy=true;
    await anim(scene,[{opacity:1,transform:'none'},{opacity:0,transform:`translateX(${-36*d}px) scale(.96)`}],160);
    hidePop();change();fl.style.transition='none';flipped=false;fl.classList.remove('flipped');void fl.offsetWidth;fl.style.transition='';draw();
    await anim(scene,[{opacity:0,transform:`translateX(${36*d}px) scale(.96)`},{opacity:1,transform:'none'}],320);
    busy=false};
  const go=d=>swap(d,()=>{i=(i+d+cards.length)%cards.length});
  fl.onclick=flipIt;
  onKey=e=>{if(e.key==='ArrowRight')go(1);else if(e.key==='ArrowLeft')go(-1);
    else if((e.key===' '&&(e.target===document.body||e.target===fl))||(e.key==='Enter'&&e.target===fl)){e.preventDefault();flipIt()}};
  const acts=el('div','actions');
  acts.append(btn('Previous',()=>go(-1),'btn ghost'),btn('Next',()=>go(1)),
    btn('Shuffle',()=>swap(1,()=>{order.sort(()=>Math.random()-.5);i=0}),'btn ghost'));
  draw();
  page(backBtn(`#/module/${m.id}`,'Back to module'),el('h1','',m.title),scene,info,acts);
}

const checker=()=>{const w=el('div','actions'),c=btn('Check',null);c.disabled=true;w.style.justifyContent='flex-start';w.append(c);return[c,w]};
const lock=x=>{x.disabled=true;x.style.animationDelay='0ms'};
function qSingle(q,box,finish){
  const opts=q.options.map((o,k)=>{const b=rise(el('button','opt',o),k+2);b.type='button';
    b.onclick=()=>{opts.forEach((x,jx)=>{lock(x);if(jx===q.answer)x.classList.add('ok')});
      if(k!==q.answer)b.classList.add('bad');finish(k===q.answer)};return b});
  box.append(...opts);
}
function qMulti(q,box,finish){
  const sel=new Set(),[chk,w]=checker();
  const opts=q.options.map((o,k)=>{const b=rise(el('button','opt',o),k+2);b.type='button';
    b.onclick=()=>{sel.has(k)?sel.delete(k):sel.add(k);b.classList.toggle('pick',sel.has(k));chk.disabled=sel.size!==q.answer.length};return b});
  chk.onclick=()=>{opts.forEach((x,jx)=>{lock(x);x.classList.remove('pick');if(q.answer.includes(jx))x.classList.add('ok');else if(sel.has(jx))x.classList.add('bad')});
    w.remove();finish(sel.size===q.answer.length&&q.answer.every(a=>sel.has(a)))};
  box.append(...opts,w);
}
function qBuild(q,box,finish){
  const seq=[],[chk,w]=checker();let opts=[];
  const refresh=()=>{opts.forEach((b,k)=>{const p=seq.indexOf(k);b.classList.toggle('pick',p>=0);b.dataset.n=p>=0?p+1:''});chk.disabled=seq.length!==q.options.length};
  opts=q.options.map((o,k)=>{const b=rise(el('button','opt step',o),k+2);b.type='button';b.dataset.n='';
    b.onclick=()=>{const p=seq.indexOf(k);if(p>=0)seq.splice(p,1);else seq.push(k);refresh()};return b});
  chk.onclick=()=>{opts.forEach(x=>lock(x));seq.forEach((k,p)=>opts[k].classList.add(q.answer[p]===k?'ok':'bad'));w.remove();
    finish(seq.every((k,p)=>k===q.answer[p]),'Correct order: '+q.answer.map((k,p)=>`${p+1}) ${q.options[k]}`).join('  '))};
  box.append(...opts,w);
}
function qMatch(q,box,finish){
  const pairs=q.options.map(o=>o.split(' -> ')),picks=[],[chk,w]=checker();
  const targets=pairs.map(p=>p[1]).sort(()=>Math.random()-.5);
  const rows=pairs.map((p,k)=>{const r=rise(el('div','match'),k+2),sel=document.createElement('select');
    sel.setAttribute('aria-label',p[0]);sel.append(new Option('Choose...',''));targets.forEach(t=>sel.append(new Option(t,t)));
    sel.onchange=()=>{picks[k]=sel.value;chk.disabled=pairs.some((_,jx)=>!picks[jx])};
    r.append(el('span','',p[0]),sel);return r});
  chk.onclick=()=>{let ok=true;rows.forEach((r,k)=>{r.querySelector('select').disabled=true;const g=picks[k]===pairs[k][1];ok=ok&&g;r.classList.add(g?'ok':'bad')});
    w.remove();finish(ok,'Correct matches: '+pairs.map(p=>`${p[0]} \u2192 ${p[1]}`).join('; '))};
  box.append(...rows,w);
}

function quizView(title,back,all,report){
  const box=el('div','quiz'),bar=el('div','bar'),s=el('span'),top=el('div','qtop');
  bar.append(s);top.append(backBtn(back,'Back'),bar);
  let cur=all,missed=[],i=0,score=0;
  const confetti=()=>{if(calm)return;const c=el('div','confetti');
    for(let k=0;k<30;k++){const p=el('i');p.style.cssText=`left:${Math.random()*100}%;background:hsl(${Math.random()*360},80%,60%);animation-delay:${Math.random()*.5}s`;c.append(p)}
    box.append(c);setTimeout(()=>c.remove(),3000)};
  const step=()=>{
    box.replaceChildren();
    s.style.width=`${i/cur.length*100}%`;
    if(i>=cur.length){
      const big=el('div','score','0'),a=el('div','actions');
      a.append(btn('Try again',()=>{cur=all;missed=[];i=0;score=0;step()}));
      if(missed.length)a.append(btn(`Retry missed (${missed.length})`,()=>{cur=missed;missed=[];i=0;score=0;step()},'btn ghost'));
      a.append(link(back,'btn ghost','Back'));
      box.append(rise(big),rise(el('p','muted center',`correct out of ${cur.length}`),1),rise(a,2));
      if(calm)big.textContent=score;else{let t0;const tick=t=>{t0??=t;const p=Math.min((t-t0)/900,1);big.textContent=Math.round(score*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(tick)};requestAnimationFrame(tick)}
      if(score/cur.length>=.7)confetti();
      report&&report(score,cur.length,cur===all);
      return}
    const q=cur[i];
    box.append(rise(el('p','muted',`${title}, question ${i+1} of ${cur.length}`)),rise(el('h2','q',q.q),1));
    if(q.code)box.append(rise(el('pre','code',q.code),1));
    const learn=()=>box.querySelectorAll('.q,.code').forEach(n=>glossify(n));if(!report)learn();
    const type=q.type||'single_mcq';
    const hint={multi_select:`Choose ${Array.isArray(q.answer)?q.answer.length:2}.`,build_list:'Tap the steps in the correct order.',matching:'Match each item to its target.'}[type];
    if(hint)box.append(rise(el('p','tag',hint),1));
    const finish=(right,extra)=>{
      if(right)score++;else missed.push(q);
      const M=store.get('mistakes',{});if(right)delete M[q.q];else M[q.q]=q;store.set('mistakes',M);
      const sh=el('div',`sheet ${right?'good':'wrong'}`),inn=el('div','in');
      inn.append(el('h3','',right?'Correct!':'Not quite'));
      if(extra)inn.append(glossify(el('p','',extra)));
      learn();const used=new Set(),ex=glossify(el('p','',q.explain||''),used),words=glossify(el('span','',q.options.join(' \n ')),used).querySelectorAll('.term');
      inn.append(ex);if(words.length){const w=el('p','words','Words in the answers: ');w.append(...words);inn.append(w)}
      inn.append(btn(i+1<cur.length?'Continue':'See score',()=>{i++;step()}));
      sh.append(inn);box.append(sh);sh.scrollIntoView({behavior:calm?'auto':'smooth',block:'nearest'})};
    ({multi_select:qMulti,build_list:qBuild,matching:qMatch}[type]||qSingle)(q,box,finish);
  };
  step();
  page(top,box);
}

const root=document.documentElement,tb=document.getElementById('theme'),tc=document.querySelector('meta[name=theme-color]');
const paint=()=>{tc.content=root.dataset.theme==='dark'?'#1b1e24':'#ffffff'};
tb.onclick=()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';
  try{localStorage.setItem('theme',root.dataset.theme)}catch{}paint()};
addEventListener('hashchange',route);
addEventListener('keydown',e=>onKey&&onKey(e));
paint();route();
