const app=document.getElementById('app'),cache={};let PATHS=[],onKey=null;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const link=(h,c,x)=>{const a=el('a',c,x);a.href=h;return a};
const btn=(x,f,c='btn')=>{const b=el('button',c,x);b.type='button';b.onclick=f;return b};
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
  PATHS.forEach(p=>{const a=link(`#/path/${p.id}`,'tile');a.append(el('h2','',p.title),el('p','muted',p.summary),el('span','tag',`${p.modules.length} modules`));g.append(a)});
  const ext=link('https://learn.microsoft.com/en-us/training/courses/dp-600t00','','Open the course on Microsoft Learn');ext.target='_blank';ext.rel='noopener';
  page(el('h1','','DP-600 learning paths'),el('p','muted','Choose a learning path, then a module, to practice with a quiz or flashcards.'),ext,g);
}

function pathView(p){
  const l=el('div','list');
  p.modules.forEach(m=>l.append(link(`#/module/${m.id}`,'tile row',m.title)));
  page(link('#/','back','Back to learning paths'),el('h1','',p.title),el('p','muted',p.summary),l);
}

function moduleView(p,m,d){
  const opt=(key,label,unit,n)=>{
    const a=n?link(`#/module/${m.id}/${key}`,'tile'):el('div','tile soon');
    a.append(el('h2','',label),el('p','muted',n?`${n} ${unit}`:'Coming soon'));return a};
  const g=el('div','grid');
  g.append(opt('quiz','Quiz','questions',d?.quiz?.length||0),opt('flashcards','Flashcards','cards',d?.flashcards?.length||0));
  page(link(`#/path/${p.id}`,'back',`Back to ${p.title}`),el('h1','',m.title),g);
}

function flashView(m,cards){
  let i=0,flip=false;const order=cards.map((_,k)=>k);
  const card=el('button','card'),info=el('p','muted center');card.type='button';
  const draw=()=>{const c=cards[order[i]];card.textContent=flip?c.a:c.q;card.classList.toggle('back',flip);
    info.textContent=`Card ${i+1} of ${cards.length}, showing the ${flip?'answer':'question'}`};
  const go=d=>{i=(i+d+cards.length)%cards.length;flip=false;draw()};
  const flipIt=()=>{flip=!flip;draw()};
  card.onclick=flipIt;
  onKey=e=>{if(e.key==='ArrowRight')go(1);else if(e.key==='ArrowLeft')go(-1);
    else if(e.key===' '&&e.target===document.body){e.preventDefault();flipIt()}};
  const acts=el('div','actions');
  acts.append(btn('Previous',()=>go(-1),'btn ghost'),btn('Next',()=>go(1)),
    btn('Shuffle',()=>{order.sort(()=>Math.random()-.5);i=0;flip=false;draw()},'btn ghost'));
  draw();
  page(link(`#/module/${m.id}`,'back','Back to module'),el('h1','',m.title),el('p','muted','Flashcards. Click the card or press space to flip, use the arrow keys to move.'),card,info,acts);
}

function quizView(m,qs){
  const box=el('div');let i=0,score=0;
  const step=()=>{
    box.replaceChildren();
    if(i>=qs.length){
      const a=el('div','actions');
      a.append(btn('Try again',()=>{i=0;score=0;step()}),link(`#/module/${m.id}`,'btn ghost','Back to module'));
      box.append(el('h2','',`You scored ${score} of ${qs.length}`),a);return}
    const q=qs[i],fb=el('div','fb'),bar=el('div','bar'),s=el('span');
    s.style.width=`${i/qs.length*100}%`;bar.append(s);
    box.append(el('p','muted',`Question ${i+1} of ${qs.length}`),bar,el('h2','',q.q));
    const opts=q.options.map((o,k)=>{const b=el('button','opt',o);b.type='button';
      b.onclick=()=>{opts.forEach((x,j)=>{x.disabled=true;if(j===q.answer)x.classList.add('ok')});
        if(k===q.answer)score++;else b.classList.add('bad');
        fb.textContent=q.explain||'';
        box.append(btn(i+1<qs.length?'Next question':'See score',()=>{i++;step()}))};
      return b});
    box.append(...opts,fb);
  };
  step();
  page(link(`#/module/${m.id}`,'back','Back to module'),el('h1','',m.title),box);
}

const root=document.documentElement,tb=document.getElementById('theme');
const paint=()=>{tb.textContent=root.dataset.theme==='dark'?'Light mode':'Dark mode'};
tb.onclick=()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';
  try{localStorage.setItem('theme',root.dataset.theme)}catch{}paint()};
addEventListener('hashchange',route);
addEventListener('keydown',e=>onKey&&onKey(e));
paint();route();
