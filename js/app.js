const app=document.getElementById('app'),cache={};let PATHS=[],onKey=null;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const anim=(e,k,d)=>calm?Promise.resolve():e.animate(k,{duration:d,easing:'cubic-bezier(.2,.8,.2,1)',fill:'forwards'}).finished;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const link=(h,c,x)=>{const a=el('a',c,x);a.href=h;return a};
const btn=(x,f,c='btn')=>{const b=el('button',c,x);b.type='button';b.onclick=f;return b};
const ICON={back:'<path d="M15 18l-6-6 6-6"/>'};
const backBtn=(h,label)=>{const a=link(h,'icon-btn back');a.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON.back}</svg>`;a.setAttribute('aria-label',label);return a};
const rise=(n,k=0)=>{n.classList.add('rise');n.style.animationDelay=`${k*70}ms`;return n};
const load=async u=>{if(!cache[u]){const r=await fetch(u);if(!r.ok)throw new Error(u);cache[u]=await r.json()}return cache[u]};
const content=id=>load(`data/modules/${id}.json`).catch(()=>null);
const findMod=id=>{for(const p of PATHS){const m=p.modules.find(x=>x.id===id);if(m)return{p,m}}};
const page=(...n)=>{const w=el('div','wrap');w.append(...n);app.append(w)};

async function route(){
  onKey=null;app.replaceChildren();window.scrollTo(0,0);
  const [,pg,id,sub]=location.hash.split('/');
  try{if(!PATHS.length)PATHS=await load('data/paths.json')}
  catch{page(el('p','',"Couldn't load data/paths.json. Serve the folder over http (for example: python -m http.server) instead of opening the file directly."));return}
  const path=PATHS.find(p=>p.id===id);
  if(pg==='path'&&path)return pathView(path);
  const f=pg==='module'&&findMod(id);
  if(f){
    const d=await content(id);
    if(sub==='flashcards'&&d?.flashcards?.length)return flashView(f.m,d.flashcards);
    if(sub==='quiz'&&d?.quiz?.length)return quizView(f.m,d.quiz);
    return moduleView(f.p,f.m,d);
  }
  home();
}

function home(){
  const g=el('div','grid');
  PATHS.forEach((p,k)=>{const a=rise(link(`#/path/${p.id}`,'tile'),k);a.append(el('h2','',p.title),el('p','muted',p.summary),el('span','tag',`${p.modules.length} modules`));g.append(a)});
  const ext=link('https://learn.microsoft.com/en-us/training/courses/dp-600t00','','Open the course on Microsoft Learn');ext.target='_blank';ext.rel='noopener';
  page(el('h1','','DP-600 learning paths'),el('p','muted','Choose a learning path, then a module, to practice with a quiz or flashcards.'),ext,g);
}

function pathView(p){
  const l=el('div','list');
  p.modules.forEach(m=>l.append(link(`#/module/${m.id}`,'tile row',m.title)));
  page(backBtn('#/','Back to learning paths'),el('h1','',p.title),el('p','muted',p.summary),l);
}

function moduleView(p,m,d){
  const opt=(key,label,unit,n,k)=>{
    const a=n?link(`#/module/${m.id}/${key}`,'tile'):el('div','tile soon');
    a.append(el('h2','',label),el('p','muted',n?`${n} ${unit}`:'Coming soon'));return rise(a,k)};
  const g=el('div','grid');
  g.append(opt('quiz','Quiz','questions',d?.quiz?.length||0,0),opt('flashcards','Flashcards','cards',d?.flashcards?.length||0,1));
  page(backBtn(`#/path/${p.id}`,`Back to ${p.title}`),el('h1','',m.title),g);
}

function flashView(m,cards){
  let i=0,flipped=false,busy=false;const order=cards.map((_,k)=>k);
  const scene=el('div','scene'),fl=el('button','flipper'),fr=el('span','face front'),bk=el('span','face back'),info=el('p','muted center');
  fl.type='button';fl.append(fr,bk);scene.append(fl);
  const draw=()=>{const c=cards[order[i]];fr.textContent=c.q;bk.textContent=c.a;info.textContent=`Card ${i+1} of ${cards.length}. Tap the card to flip it.`};
  const flipIt=()=>{flipped=!flipped;fl.classList.toggle('flipped',flipped)};
  const swap=async(d,change)=>{
    if(busy)return;busy=true;
    await anim(scene,[{opacity:1,transform:'none'},{opacity:0,transform:`translateX(${-36*d}px) scale(.96)`}],160);
    change();fl.style.transition='none';flipped=false;fl.classList.remove('flipped');void fl.offsetWidth;fl.style.transition='';draw();
    await anim(scene,[{opacity:0,transform:`translateX(${36*d}px) scale(.96)`},{opacity:1,transform:'none'}],320);
    busy=false};
  const go=d=>swap(d,()=>{i=(i+d+cards.length)%cards.length});
  fl.onclick=flipIt;
  onKey=e=>{if(e.key==='ArrowRight')go(1);else if(e.key==='ArrowLeft')go(-1);
    else if(e.key===' '&&e.target===document.body){e.preventDefault();flipIt()}};
  const acts=el('div','actions');
  acts.append(btn('Previous',()=>go(-1),'btn ghost'),btn('Next',()=>go(1)),
    btn('Shuffle',()=>swap(1,()=>{order.sort(()=>Math.random()-.5);i=0}),'btn ghost'));
  draw();
  page(backBtn(`#/module/${m.id}`,'Back to module'),el('h1','',m.title),el('p','muted','Flashcards. Tap the card or press space to flip, use the arrow keys to move.'),scene,info,acts);
}

function quizView(m,qs){
  const box=el('div'),bar=el('div','bar'),s=el('span');bar.append(s);let i=0,score=0;
  const step=()=>{
    box.replaceChildren();
    s.style.width=`${i/qs.length*100}%`;
    if(i>=qs.length){
      const big=el('div','score','0'),a=el('div','actions');
      a.append(btn('Try again',()=>{i=0;score=0;step()}),link(`#/module/${m.id}`,'btn ghost','Back to module'));
      box.append(rise(big),rise(el('p','muted center',`correct out of ${qs.length}`),1),rise(a,2));
      if(calm)big.textContent=score;else{let t0;const tick=t=>{t0??=t;const p=Math.min((t-t0)/900,1);big.textContent=Math.round(score*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(tick)};requestAnimationFrame(tick)}
      return}
    const q=qs[i],fb=el('div','fb');
    box.append(rise(el('p','muted',`Question ${i+1} of ${qs.length}`)),rise(el('h2','',q.q),1));
    const opts=q.options.map((o,k)=>{const b=rise(el('button','opt',o),k+2);b.type='button';
      b.onclick=()=>{opts.forEach((x,j)=>{x.disabled=true;x.style.animationDelay='0ms';if(j===q.answer)x.classList.add('ok')});
        if(k===q.answer)score++;else b.classList.add('bad');
        fb.textContent=q.explain||'';rise(fb);
        box.append(rise(btn(i+1<qs.length?'Next question':'See score',()=>{i++;step()})))};
      return b});
    box.append(...opts,fb);
  };
  step();
  page(backBtn(`#/module/${m.id}`,'Back to module'),el('h1','',m.title),bar,box);
}

const root=document.documentElement,tb=document.getElementById('theme'),tc=document.querySelector('meta[name=theme-color]');
const paint=()=>{const d=root.dataset.theme==='dark';tc.content=d?'#1f232b':'#ffffff'};
tb.onclick=()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';
  try{localStorage.setItem('theme',root.dataset.theme)}catch{}paint()};
addEventListener('hashchange',route);
addEventListener('keydown',e=>onKey&&onKey(e));
paint();route();
