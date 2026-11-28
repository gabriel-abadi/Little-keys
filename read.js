/* Read music tab: notes on a staff, a note-reading game and songs, with three players.
   Uses the same song data as the Play tab (window.LK from index.html). */
const {parse,allSongs,tone,COL,NAMES,toast,esc}=window.LK;
const $=id=>document.getElementById(id);
const ld=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}};
const sv=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};

/* players */
let players=ld('lk-players',null);
if(!Array.isArray(players)||players.length!==3)players=[1,2,3].map(i=>({name:'Player '+i,game:{},songs:{}}));
let cur=Math.min(2,Math.max(0,+ld('lk-player',0)||0));
const P=()=>players[cur];
const save=()=>{sv('lk-players',players);sv('lk-player',cur)};
function renderPlayers(){
  $('rplayers').innerHTML=players.map((p,i)=>`<button type="button" data-i="${i}" class="${i===cur?'on':''}">${['🐣','🦊','🦉'][i]} ${esc(p.name)}</button>`).join('');
  $('rpname').value=P().name;
}
$('rplayers').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;cur=+b.dataset.i;save();renderPlayers();render()};
$('rpname').oninput=()=>{P().name=$('rpname').value.trim()||'Player '+(cur+1);save();
  const b=$('rplayers').children[cur];if(b)b.textContent=['🐣','🦊','🦉'][cur]+' '+P().name};

/* staff drawing (SVG). wi = white-key index: octave*7 + C..B, so each step is one line or space. */
const S=10,CW=46;
function geo(cl){
  if(cl==='both')return{H:250,st:[{T:40,bot:30,c:'treble'},{T:130,bot:18,c:'bass'}],lab:240};
  return{H:165,st:[cl==='bass'?{T:45,bot:18,c:'bass'}:{T:45,bot:30,c:'treble'}],lab:155};
}
const yOf=(st,wi)=>st.T+(st.bot+8-wi)*S/2;
function noteSvg(n,x,st,col){
  const y=yOf(st,n.wi),mid=st.T+20,len=n.len||1;let s='';
  if(n.wi<st.bot-1)for(let w=st.bot-2;w>=n.wi;w-=2)s+=`<line x1="${x-11}" x2="${x+11}" y1="${yOf(st,w)}" y2="${yOf(st,w)}" class="sl"/>`;
  if(n.wi>st.bot+9)for(let w=st.bot+10;w<=n.wi;w+=2)s+=`<line x1="${x-11}" x2="${x+11}" y1="${yOf(st,w)}" y2="${yOf(st,w)}" class="sl"/>`;
  if(/[♯♭]/.test(n.label))s+=`<text x="${x-19}" y="${y+5}" font-size="17" fill="${col}">${n.label.includes('♯')?'♯':'♭'}</text>`;
  const hollow=len>=2;
  s+=`<ellipse cx="${x}" cy="${y}" rx="6.4" ry="4.7" transform="rotate(-20 ${x} ${y})" fill="${hollow?'none':col}" stroke="${col}" stroke-width="${hollow?2.2:1}"/>`;
  if(len<4)s+=y>mid?`<line x1="${x+5.6}" x2="${x+5.6}" y1="${y-2}" y2="${y-34}" stroke="${col}" stroke-width="1.6"/>`
                   :`<line x1="${x-5.6}" x2="${x-5.6}" y1="${y+2}" y2="${y+34}" stroke="${col}" stroke-width="1.6"/>`;
  if(len===3)s+=`<circle cx="${x+11}" cy="${(n.wi-st.bot)%2?y:y-4}" r="2" fill="${col}"/>`;
  return s;
}
function restChunks(b){const c=[];while(b>=1){const v=b>=4?4:b>=2?2:1;c.push(v);b-=v}return c}
function restSvg(v,x,st){
  const m=st.T+20;
  if(v===4)return `<rect x="${x-6}" y="${m-10}" width="12" height="5" fill="currentColor"/>`;
  if(v===2)return `<rect x="${x-6}" y="${m-5}" width="12" height="5" fill="currentColor"/>`;
  return `<path d="M${x-3} ${m-15} l6 7 l-5 6 l6 7 q-8 -4 -4 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>`;
}
/* line: [{n,i,x,w,sti?} | {rest,x,w}] ; cur: index of the note to play now */
function lineSvg(line,cl,W,cur,o={}){
  const g=geo(cl);let s='',back='';
  for(const st of g.st){
    for(let k=0;k<5;k++)s+=`<line x1="0" x2="${W}" y1="${st.T+k*S}" y2="${st.T+k*S}" class="sl"/>`;
    s+=st.c==='treble'?`<text class="clef" x="3" y="${yOf(st,st.bot+2)}" font-size="40" fill="currentColor">𝄞</text>`
                      :`<text class="clef" x="3" y="${yOf(st,st.bot+6)}" font-size="40" fill="currentColor">𝄢</text>`;
  }
  if(g.st.length>1)s+=`<line x1="0.8" x2="0.8" y1="${g.st[0].T}" y2="${g.st[1].T+40}" class="sl" stroke-width="2"/>`;
  for(const it of line){
    const cx=CW+it.x+it.w/2;
    if(it.rest){restChunks(it.rest).forEach((v,k)=>s+=restSvg(v,CW+it.x+12+24*k,g.st[0]));continue}
    const n=it.n,st=g.st[it.sti!=null?it.sti:(g.st.length>1&&n.midi<60?1:0)];
    const now=it.i===cur,done=it.i<cur;
    const col=o.okCol&&now?o.okCol:now?COL[n.letter]:'currentColor';
    if(now)back+=`<rect x="${cx-17}" y="2" width="34" height="${g.H-4}" rx="12" fill="${COL[n.letter]}" opacity=".13"/>`;
    s+=`<g opacity="${done?.35:1}">${noteSvg(n,cx,st,col)}`;
    if(o.names||(now&&o.hint))s+=`<text x="${cx}" y="${g.lab}" text-anchor="middle" font-size="16" font-weight="600" fill="${COL[n.letter]}">${esc(n.label)}</text>`;
    s+='</g>';
  }
  return `<svg viewBox="0 0 ${W} ${g.H}" class="staff" role="img" aria-label="Music staff">${back}${s}</svg>`;
}
const isOk=(m,want)=>$('roct').checked?m%12===want%12:m===want;

/* small keyboard */
let rkeys={};
function buildKb(lo,hi){
  const kb=$('rkb');kb.innerHTML='';rkeys={};
  const whites=[];for(let m=lo;m<=hi;m++)if(!NAMES[m%12].includes('#'))whites.push(m);
  kb.style.minWidth=whites.length*36+'px';const ww=100/whites.length;
  for(let m=lo;m<=hi;m++){
    const black=NAMES[m%12].includes('#'),k=document.createElement('div');
    k.className='k '+(black?'b':'w');k.dataset.m=m;
    if(black){const i=whites.indexOf(m-1);k.style.left=`calc(${(i+1)*ww}% - ${ww*.3}%)`;k.style.width=ww*.6+'%'}
    else{const s=document.createElement('span');s.className='rlbl';s.textContent=NAMES[m%12]+(m===60?'•':'');k.append(s)}
    kb.append(k);rkeys[m]=k;
  }
  rlabels();
  requestAnimationFrame(()=>{const w=kb.parentElement,k=rkeys[60]||rkeys[lo];if(k)w.scrollLeft=k.offsetLeft-w.clientWidth/2});
}
function rlabels(){for(const l of document.querySelectorAll('.rlbl'))l.style.visibility=$('rnames').checked?'visible':'hidden'}
function flash(m,cls){const k=rkeys[m];if(!k)return;k.classList.remove('hitok','hitbad');k.classList.add(cls);clearTimeout(k._t);k._t=setTimeout(()=>k.classList.remove(cls),280)}
$('rkb').addEventListener('pointerdown',e=>{
  const k=e.target.closest('.k');if(!k)return;e.preventDefault();
  const m=+k.dataset.m;tone(m,.4);onKey(m);
});

/* note game: new notes are added as the player reads the current ones */
const LV={
  treble:[['C4','D4','E4'],['F4','G4'],['A4','B4','C5'],['D5','E5','F5','G5'],['B3','A3','A5']],
  bass:[['C4','B3','A3'],['G3','F3'],['E3','D3','C3'],['B2','A2','G2','F2'],['D4','E4','E2']]};
const NEED=8;
let mode='game',clef='treble',game=null;
const gst=c=>(P().game[c]=P().game[c]||{lvl:0,streak:0,read:0});
function pool(c,l){const p=[];LV[c].slice(0,l+1).forEach((g,k)=>g.forEach(x=>{p.push(x);if(k===l&&l>0)p.push(x)}));return p}
function nextNote(){
  const c=clef==='both'?(Math.random()<.5?'treble':'bass'):clef;
  const p=pool(c,gst(c).lvl);let x;
  do{x=p[Math.floor(Math.random()*p.length)]}while(p.length>1&&game&&game.x===x);
  game={c,x,n:parse(x).notes[0],wrong:0,ok:false};drawGame();
}
function drawGame(){
  const g=gst(game.c),max=LV[game.c].length;
  const lvlTxt=clef==='both'?`${game.c==='treble'?'Treble':'Bass'} level ${g.lvl+1} of ${max}`:`Level ${g.lvl+1} of ${max}`;
  const dots=g.lvl+1<max?` · <span class="streak">${'★'.repeat(Math.min(g.streak,NEED))}<span class="off">${'★'.repeat(NEED-Math.min(g.streak,NEED))}</span></span>`:'';
  $('rstat').innerHTML=`${esc(P().name)} · ${lvlTxt} · ${g.read} notes read${dots}`;
  const W=200,it={n:game.n,i:0,x:0,w:W-CW,sti:clef==='both'?(game.c==='treble'?0:1):0};
  $('rstaff').innerHTML=lineSvg([it],clef,W,0,{names:$('rnames').checked,hint:game.wrong>=2,okCol:game.ok?'#2fbf71':null});
  $('rmsg').textContent=game.ok?['Yes!','Great!','Well read!','Super!'][Math.floor(Math.random()*4)]:game.wrong?'Try again – look at the line or space.':'Find this note on the piano.';
}
function gameKey(m){
  if(!game||game.ok)return;
  const g=gst(game.c);
  if(isOk(m,game.n.midi)){
    flash(m,'hitok');game.ok=true;
    if(!game.wrong){g.streak++;g.read++}
    if(g.streak>=NEED&&g.lvl+1<LV[game.c].length){g.lvl++;g.streak=0;toast('New notes: '+LV[game.c][g.lvl].map(x=>x.replace(/\d/,'')).join(' '))}
    save();drawGame();setTimeout(nextNote,700);
  }else{flash(m,'hitbad');game.wrong++;g.streak=0;save();drawGame()}
}

/* songs on the staff */
let rsong=null,rpos=0,rmiss=0,rdemo=[],lastLine=-1;
function songItems(ns){
  const out=[];let beat=0;
  ns.forEach((n,i)=>{
    const t=typeof n.t==='number'?n.t:beat;
    if(t>beat+.01)out.push({rest:Math.round(t-beat)});
    out.push({n,i});beat=t+(n.len||1);
  });
  for(const it of out)it.w=it.rest?24*restChunks(it.rest).length:30+8*Math.min(3,(it.n.len||1)-1)+(/[♯♭]/.test(it.n.label)?10:0);
  return out;
}
function packLines(its,W){
  const res=[];let line=[],x=0;const avail=W-CW-8;
  for(const it of its){if(x+it.w>avail&&line.length){res.push(line);line=[];x=0}it.x=x;line.push(it);x+=it.w}
  if(line.length)res.push(line);return res;
}
function songList(){
  $('rbody').innerHTML=`<p class="hint">Pick a song to read from the staff. The coloured note is the one to play.</p><div class="grid" id="rsongs">`+allSongs().map(s=>{
    const st=P().songs[s.id]||0;
    return `<button class="song" type="button" data-s="${esc(s.id)}"><b>${esc(s.name)}</b><small>${st?'<span style="color:#ffc53d">'+'★'.repeat(st)+'</span>':'Not played yet'}</small></button>`;
  }).join('')+'</div>';
  buildKb(48,84);
}
function openSong(id){
  const sg=allSongs().find(s=>s.id===id);if(!sg)return;
  const ns=parse(sg.notes).notes;if(!ns.length){toast('This song has no notes yet');return}
  rsong={id,name:sg.name,notes:ns,items:songItems(ns)};
  $('rbody').innerHTML=`<div class="ptop"><button id="rback" type="button">← Songs</button><h2>${esc(sg.name)}</h2><div class="row"><button id="rlisten" type="button">▶ Listen</button><button id="ragain" type="button">↺ Again</button></div></div><div id="rlines" class="lines"></div>`;
  $('rback').onclick=()=>{stopR();rsong=null;songList()};
  $('ragain').onclick=()=>{stopR();rpos=0;rmiss=0;drawSong()};
  $('rlisten').onclick=listen;
  const mn=Math.min(...ns.map(n=>n.midi)),mx=Math.max(...ns.map(n=>n.midi));
  const lo=Math.min(48,Math.floor(mn/12)*12);buildKb(lo,Math.max(lo+35,Math.floor(mx/12)*12+11));
  rpos=0;rmiss=0;lastLine=-1;drawSong();
}
function drawSong(hl){
  const at=hl!=null?hl:rpos;
  if(rpos>=rsong.notes.length&&hl==null){finishSong();return}
  const W=Math.max(250,Math.round(($('rlines').clientWidth||340)/1.25)),lines=packLines(rsong.items,W);
  let li=0;
  $('rlines').innerHTML=lines.map((ln,k)=>{const c=ln.some(it=>it.i===at);if(c)li=k;return `<div class="ln${c?' cur':''}">${lineSvg(ln,clef,W,at,{names:$('rnames').checked})}</div>`}).join('');
  if(li!==lastLine){lastLine=li;const el=$('rlines').children[li];if(el&&el.scrollIntoView&&rpos>0)el.scrollIntoView({block:'nearest',behavior:'smooth'})}
}
function finishSong(){
  const r=rmiss/rsong.notes.length,s=r<=.1?3:r<=.35?2:1;
  if(s>(P().songs[rsong.id]||0)){P().songs[rsong.id]=s;save()}
  $('rlines').innerHTML=`<div class="done"><div class="stars">${'★'.repeat(s)}<span class="off">${'★'.repeat(3-s)}</span></div><h2>${['Nice try – read it again!','Great reading!','Perfect reading!'][s-1]}</h2><p class="hint">${esc(P().name)} · ${rsong.notes.length} notes · ${rmiss} oops</p><div class="row" style="justify-content:center"><button class="pri" type="button" id="ragain2">Play again</button><button type="button" id="rsongs2">More songs</button></div></div>`;
  $('ragain2').onclick=()=>{rpos=0;rmiss=0;drawSong()};$('rsongs2').onclick=()=>{rsong=null;songList()};
  [0,4,7,12].forEach((d,i)=>tone(72+d,.25,i*.12));
}
function songKey(m){
  if(!rsong||rpos>=rsong.notes.length||rdemo.length)return;
  const want=rsong.notes[rpos].midi;
  if(isOk(m,want)){flash(m,'hitok');rpos++;drawSong()}else{rmiss++;flash(m,'hitbad')}
}
function stopR(){rdemo.forEach(clearTimeout);rdemo=[];const b=$('rlisten');if(b)b.textContent='▶ Listen'}
function listen(){
  if(rdemo.length){stopR();drawSong();return}
  if(rpos>=rsong.notes.length){rpos=0;rmiss=0}
  $('rlisten').textContent='■ Stop';
  const ns=rsong.notes,beat=.5;let t=0;
  for(let i=rpos;i<ns.length;i++){
    const n=ns[i],d=(n.len||1)*beat;
    rdemo.push(setTimeout(()=>{tone(n.midi,d*.9);drawSong(i)},t*1000));
    const nx=ns[i+1];t+=nx&&typeof n.t==='number'&&typeof nx.t==='number'?(nx.t-n.t)*beat:d;
  }
  rdemo.push(setTimeout(()=>{stopR();drawSong()},t*1000+100));
}

/* tab */
function render(){
  stopR();
  for(const [id,v] of [['rmode',mode],['rclef',clef]])for(const b of $(id).children)b.classList.toggle('on',b.dataset.v===v);
  if(mode==='game'){
    rsong=null;
    $('rbody').innerHTML='<div class="staffbox"><p id="rstat" class="rstat"></p><div id="rstaff"></div><p id="rmsg" class="rmsg" aria-live="polite"></p></div>';
    buildKb(clef==='bass'?36:clef==='both'?36:57,clef==='bass'?64:84);
    game=null;nextNote();
  }else if(rsong)openSong(rsong.id);else songList();
}
for(const id of ['rmode','rclef'])$(id).addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(id==='rmode')mode=b.dataset.v;else clef=b.dataset.v;
  render();
});
$('rnames').onchange=()=>{rlabels();if(mode==='game'&&game)drawGame();else if(rsong&&rpos<rsong.notes.length)drawSong()};
function onKey(m){mode==='game'?gameKey(m):songKey(m)}
window.LK.onKey=onKey;
$('rbody').addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(b)openSong(b.dataset.s)});
$('tabRead').onclick=()=>{window.LK.stopDemo();window.LK.show('read');renderPlayers();render()};
$('tabPlay').addEventListener('click',stopR);
