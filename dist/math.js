'use strict';
// Super L.E.O. Learning (math.html): number line, ten frames, spelling and grammar. Spelling and grammar
// levels are in words.js, which loads after this file and starts the page (startPage).
// An island map links the levels; the last level is a lava castle. Each level is a
// chain of problems: each answer carries the hero on from where the last one landed, until the goal.
// Number line: platforms are numbers. A right answer hops to it and up the flagpole; a wrong answer
// hops to the chosen number, the platform crumbles and he falls.
// Ten frames: he throws star balls into the ten frame on a monster (adding) or busts blocks off a
// friend's cage (taking away). A wrong answer throws that many, then his ledge crumbles and he falls.
const $=id=>document.getElementById(id),canvas=$('math-canvas'),NJ=window.NumberJump,sound=window.GameSound;
let ctx=canvas.getContext('2d');
const VW=1200,VH=560,KEY='superLeoNumberJump',HERO=1.6;
// Map spots: the start, then one per level. The last level is the castle.
const MAPS={5:[[110,410],[270,310],[440,400],[610,300],[780,390],[985,300]],10:[[90,455],[220,455],[360,415],[500,455],[640,415],[780,455],[920,415],[1070,320],[940,225],[780,245],[565,235]]};
const MODE_NAMES={line:'Number line',frames:'Ten frames',spell:'Spelling',grammar:'Grammar'},ISLANDS={line:'NUMBER ISLAND',frames:'TEN FRAME ISLAND',spell:'LETTER ISLAND',grammar:'SENTENCE ISLAND'};
// Each game's practice memory: math uses NumberJump's model, spelling and grammar use WordJump's.
function memories(p){const WJm=window.WordJump;return {line:NJ.learner(p?.learner),frames:NJ.learner(p?.frames),spell:WJm.learner(p?.spell,'spell'),grammar:WJm.learner(p?.grammar,'grammar')}}
// The family's players. Each has a name, a character, settings, stars and two practice memories
// (a slip on the number line is a different slip in a ten frame). Each device remembers who
// played on it last; that is not shared.
const PLAYER_KEY='superLeoMathPlayer';
let family=readFamily(),me=null,opts=NJ.settings({}),models=memories(null),model=models.line;
let editing=null,pickedHero='leo',removeArmed=false;
let L,prob,support,leo={x:0,y:0,face:1},hero={x:0,y:0,face:1},queue=[],seg=null,state='map',scene='map',tries=0,hint=false,wrongs=[],started=0;
let lvl=null,doneArcs=[],stepCells=[];
let cells=[],marks=[],glowCells=false,foe={k:0,laugh:0},cageK=0,buddy={x:0,y:0,face:-1};
let trail=[],flagRise=0,confetti=[],glow=null,drop=null,blink=0,clock=0,results=[],recent=[],castleFlag=0,answerInput=null,shakeTimer,resetArmed=false;

function readFamily(){try{return NJ.family(JSON.parse(localStorage.getItem(KEY)||'null'))}catch{return NJ.family(null)}}
function keepLocal(){try{localStorage.setItem(KEY,JSON.stringify(family))}catch{}}
// Every change counts up the player's `changes`, so the copy with more changes is the newer one.
function writeSaved(){if(!me)return;me.settings=opts;me.learner=models.line;me.frames=models.frames;me.spell=models.spell;me.grammar=models.grammar;touch(me)}
function touch(p){p.changes++;keepLocal();pushShared()}
function myName(){return me?.name||''}
function heroName(){return (NJ.heroes.find(h=>h.id===me?.hero)||NJ.heroes[0]).name}
// Play as this player. Their settings start a new course unless `keepCourse` and a level is under way.
function usePlayer(p,keepCourse=false){
 me=p;models=memories(p);me.learner=models.line;me.frames=models.frames;me.spell=models.spell;me.grammar=models.grammar;
 // Pick up where they were on the map. A course arriving from another device waits until this one is back on the map.
 if(!keepCourse||scene==='map'&&state!=='round'){opts=NJ.settings(p.settings);showMode();newRound(savedCourse(p))}
 model=models[opts.mode];try{localStorage.setItem(PLAYER_KEY,p.id)}catch{}
 updateHud();
}

// ----- Progress shared through Home Assistant -----
// The Super L.E.O. Math app on Home Assistant serves this page with api/math: one shared copy of the
// settings, stars and both practice memories, so progress follows him between devices. Anywhere
// else (the launcher, a file, the plain /local copy) api/math is missing and this browser keeps it.
const shared={on:false,rev:0,busy:false,again:false,state:'checking',retry:null};
// Other devices' players are merged in player by player (see NumberJump.mergeFamilies).
function saveNote(){
 const t={checking:'Checking for saved progress…',local:'Progress is saved in this browser.',saved:'☁ Progress is saved on Home Assistant, so each player can pick up on any device.',saving:'☁ Saving to Home Assistant…',offline:'Can’t reach Home Assistant right now. Progress is kept on this device and will be sent when it’s back.'}[shared.state];
 $('save-status').textContent=t;
 // While Home Assistant is away, try again every 30 seconds.
 if(shared.state==='offline'&&!shared.retry)shared.retry=setTimeout(()=>{shared.retry=null;pullShared()},30000);
}
async function pullShared(){
 if(shared.busy)return;
 let r;try{const res=await fetch('api/math',{cache:'no-store'});r=res.ok?await res.json():null}catch{r=null}
 if(!r||!Number.isInteger(r.rev)){if(!shared.on)shared.state='local';else shared.state='offline';saveNote();return}
 shared.on=true;shared.rev=r.rev;
 const theirs=NJ.family(r.data);take(NJ.mergeFamilies(family,theirs));
 // This device has something the shared copy lacks (played while Home Assistant was away, or a new player).
 if(!NJ.sameFamily(family,theirs)){pushShared();return}
 shared.state='saved';saveNote();
}
// Take a merged copy. The current player's progress is swapped in only when another device has more
// of it, and their settings change only between courses, so a level in progress is never swapped.
function take(merged){
 family=merged;keepLocal();
 if(me){const mine=family.players[me.id];if(!mine||mine.deleted){me=null;openPlayers()}else if(mine!==me)usePlayer(mine,true)}
 else if(!$('players').open)openPlayers();
 // A new device asking for its first player shows the family's players once they arrive.
 if($('players').open&&(editing===null||editing==='new'&&!$('player-name').value&&NJ.roster(family).length)){editing=null;renderPlayers()}
 updateHud();
}
function pushShared(){
 if(!shared.on)return;if(shared.busy){shared.again=true;return}
 shared.busy=true;shared.again=false;shared.state='saving';saveNote();
 fetch('api/math',{method:'PUT',headers:{'Content-Type':'application/json','X-Game-Save':'1'},body:JSON.stringify({base:shared.rev,data:family})})
  .then(async res=>{
   const r=await res.json().catch(()=>({}));
   if(res.status===409&&Number.isInteger(r.rev)){
    // Another device saved first: merge player by player and send the result.
    shared.rev=r.rev;const theirs=NJ.family(r.data);take(NJ.mergeFamilies(family,theirs));if(!NJ.sameFamily(family,theirs))shared.again=true;
   }else if(res.ok&&Number.isInteger(r.rev)){shared.rev=r.rev;shared.state='saved'}
   else shared.state='offline';
  })
  .catch(()=>{shared.state='offline'})
  .finally(()=>{shared.busy=false;if(shared.again)pushShared();else{if(shared.state==='saving')shared.state='saved';saveNote()}});
}
function lerp(a,b,k){return a+(b-a)*k}
function say(s){$('feedback').textContent=s}
function mapSpots(){return MAPS[opts.round].map(([x,y])=>({x,y}))}
function isCastle(){return results.length+1>=opts.round}

// Fit the whole number line on screen: 0–10 at full size, 0–20 scaled down.
// The flag is after the last number, or before 0 on a taking-away level.
function makeLayout(max,castle,side='right'){
 const n=max+1,S=Math.min(120,Math.max(72,Math.floor((VW-280)/n))),P=Math.min(60,Math.round(S*.62)),flagW=150,lead=side==='left'?flagW+(S-P):0;
 const worldW=40+n*S+(S-P)+flagW+40,scale=Math.min(1,VW/worldW),viewW=VW/scale,viewH=VH/scale,left=(viewW-worldW)/2+40+lead;
 const x=i=>left+i*S+S/2,flagLeft=side==='left'?x(0)-P/2-(S-P)-flagW:x(max)+P/2+(S-P);
 return {max,castle,side,S,P,scale,viewW,viewH,top:viewH-150,liquid:viewH-46,x,flagLeft,flagW,poleX:side==='left'?flagLeft+36:flagLeft+flagW-36};
}
function spot(i){return {x:L.x(i),y:L.top}}

// ----- Map -----
// A new course, or one picked up again with the levels already finished.
function newRound(done=[]){
 results=done.map(r=>({...r,wrong:r.wrong.slice()}));recent=[];confetti=[];castleFlag=0;queue=[];seg=null;scene='map';lvl=null;
 $('round-done').hidden=true;$('solved').hidden=true;
 const m=mapSpots(),at=results.length;hero={x:m[at].x,y:m[at].y,face:1};walkTo(at+1);
}
// The finished levels a player saved in this game for these settings; none if that course was finished or the settings changed.
function savedCourse(p,s=NJ.settings(p.settings)){
 const c=p.courses?.[s.mode];
 // Nothing saved for this game (an older version did not save it): rebuild it from the answers.
 if(!c&&(s.mode==='line'||s.mode==='frames'))return NJ.rebuildCourse(s.mode==='line'?p.learner:p.frames,s);
 return c&&c.key===NJ.courseKey(s)&&c.results.length<s.round?c.results:[];
}
// Save where this player is on this game's map (a level part-way through starts again from its beginning).
function saveCourse(){if(!me)return;me.courses={...me.courses,[opts.mode]:{key:NJ.courseKey(opts),results:results.map(r=>({text:r.text,first:r.first,wrong:r.wrong.slice()}))}};writeSaved()}
function startOver(){newRound();saveCourse()}
function walkTo(i){
 const m=mapSpots(),to=m[i];state='map-walk';
 queue.push({type:'walk',obj:hero,to,dur:Math.max(.5,Math.hypot(to.x-hero.x,to.y-hero.y)/230)});
 queue.push({type:'wait',dur:0,start:()=>{state='map';updateHud();$('play-level').focus()}});
 updateHud();
}
// Ten frames with "both" alternate: monster levels fill up, cage levels bust down.
function playLevel(){
 if(state!=='map'||!me)return;sound?.unlock?.();
 if(isWords()){startWordLevel();return}
 const down=opts.op==='sub'||opts.mode==='frames'&&opts.op==='mix'&&results.length%2===1,plan=NJ.levelPlan(opts,down);
 lvl={...plan,pos:plan.start,step:0,first:true,wrong:[],done:[]};
 scene='level';L=opts.mode==='frames'?makeFrames(opts.max,isCastle(),down?'cage':'foe'):makeLayout(opts.max,isCastle(),down?'left':'right');
 confetti=[];doneArcs=[];trail=[];queue=[];seg=null;flagRise=0;glow=null;drop=null;blink=0;
 leo=L.frames?{x:L.ledgeX+105,y:L.ledgeTop,face:1}:{x:L.x(lvl.pos),y:L.top,face:down?-1:1};
 if(L.frames)setupFrames();
 newProblem();
}
function backToMap(){
 scene='map';confetti=[];$('solved').hidden=true;
 const m=mapSpots(),here=m[results.length];hero={x:here.x,y:here.y,face:1};
 if(results.length<opts.round){walkTo(results.length+1);return}
 // The castle is cleared: raise its flag, then show the course summary.
 state='map-walk';
 queue.push({type:'castle',obj:hero,dur:1.2,start:()=>{sound?.effect?.('win');burst(here.x,here.y-120,90,null)}});
 queue.push({type:'wait',dur:.8});queue.push({type:'wait',dur:0,start:showRoundDone});updateHud();
}

// ----- One level: a chain of problems, one step at a time -----
// Each problem starts where the last one landed. The castle asks the trickiest ones.
function newProblem(){
 prob=NJ.nextStep(model,opts,lvl.pos,lvl.goal,lvl.steps-lvl.step,{recent,hard:L.castle,back:opts.op==='mix'});
 if(!prob){lvl.goal=lvl.pos;if(L.frames)planFramesFinish();else planFinish();state='run';return}
 support=NJ.support(model,prob,opts.mode);
 recent=recent.concat(NJ.key(prob)).slice(-3);
 tries=0;wrongs=[];hint=false;doneArcs=doneArcs.concat(trail.map(a=>({...a,k:1})));trail=[];glow=null;drop=null;state='ask';started=Date.now();
 if(L.frames){stepCells=cells.slice();marks=[];glowCells=false}else leo.face=Math.sign(lvl.goal-lvl.pos)||leo.face;
 renderEquation();$('solved').hidden=true;
 say((L.castle&&lvl.step===0?'🏰 Castle level! ':'')+(support.tip||plainPrompt()));
 updateHud();answerInput.focus();
}
function startSpot(){return L.frames?{x:L.ledgeX+105,y:L.ledgeTop,face:1}:{x:L.x(prob.start),y:L.top,face:Math.sign(lvl.goal-prob.start)||1}}
function plainPrompt(){
 const p=prob,boss=L.castle?'the boss':'the monster',here=lvl.step?`You're on ${p.a}.`:`Start at ${p.a}.`;
 if(!L.frames)return p.blank==='b'?`How many hops from ${p.a} to ${p.end}?`:p.op==='add'?`${here} Hop forward ${p.b}.`:`${here} Hop back ${p.b}.`;
 if(L.kind==='foe'){
  if(p.blank==='b')return `The ten frame on ${boss} has ${p.a}. How many more make ${p.end}?`;
  return p.op==='add'?`The ten frame on ${boss} has ${p.a}. Throw ${p.b} more!`:`${boss[4].toUpperCase()+boss.slice(5)} shook ${p.b} off! It had ${p.a}.`;
 }
 return p.op==='sub'?`${p.a} ${p.a===1?'block traps':'blocks trap'} your friend. Bust ${p.b}!`:`Oh no, ${p.b} more ${p.b===1?'block falls':'blocks fall'} on the cage! It had ${p.a}.`;
}
function renderEquation(){
 const eq=$('equation');eq.textContent='';$('sky-problem').classList.remove('words');
 const part=(t,c)=>{const s=document.createElement('span');s.textContent=t;if(c)s.className=c;eq.append(s)};
 answerInput=document.createElement('input');answerInput.id='answer';answerInput.inputMode='numeric';answerInput.maxLength=2;answerInput.autocomplete='off';
 answerInput.setAttribute('aria-label',prob.blank==='b'?(L.frames?'How many more?':'How many hops?'):'Your answer');
 answerInput.addEventListener('input',()=>{answerInput.value=answerInput.value.replace(/\D/g,'').slice(0,2)});
 part(String(prob.a));part(prob.symbol,'op');
 if(prob.blank==='b')eq.append(answerInput);else part(String(prob.b));
 part('=','op');
 if(prob.blank==='answer')eq.append(answerInput);else part(String(prob.end));
}
function updateHud(){
 const total=opts.round,onMap=scene==='map',level=Math.max(1,Math.min(results.length+(state==='solved'?0:1),total));
 $('map-name').textContent=ISLANDS[opts.mode];
 $('round-label').textContent=onMap?`${ISLANDS[opts.mode]} · LEVEL ${level} OF ${total}`:`LEVEL ${level} OF ${total}${L?.castle?' · CASTLE':''}${lvl?` · STEP ${Math.min(lvl.step+1,lvl.steps)} OF ${lvl.steps}`:''}`;
 $('progress').textContent=results.map(r=>r.first?'★':'✓').join(' ')+(results.length<total?' ●'+' ○'.repeat(Math.max(0,total-results.length-1)):'');
 $('stars').textContent=`⭐ ${me?.stars||0}`;$('player-chip').textContent=me?`👤 ${me.name}`:'👤 Players';
 $('sky-problem').hidden=onMap;$('feedback').hidden=onMap;$('map-panel').hidden=!onMap||results.length>=total;
 $('play-level').disabled=state!=='map';
 $('play-level').textContent=isCastle()?'🏰 Enter the castle':`▶ Play level ${results.length+1}`;
 $('map-note').textContent=state==='map-walk'?`${heroName()} is walking…`:isCastle()?'The last level. Watch out for the lava!':'Ready for the next level?';
 $('skip').hidden=!['run','fall','map-walk'].includes(state);$('hint').disabled=state!=='ask';$('go').disabled=state!=='ask';
 $('pad').hidden=onMap||isWords();$('hint').hidden=onMap;$('go').hidden=isWords();
 if(answerInput)answerInput.disabled=state!=='ask';
}
// The number typed so far, shown as a highlighted platform or ten-frame square.
function preview(){if(scene!=='level'||state!=='ask'||L.words||prob.blank!=='answer'||!answerInput?.value)return null;const n=Number(answerInput.value);return n<=(L.frames?L.cap:L.max)&&(n>0||!L.frames)?n:null}

function submit(){
 if(state!=='ask'||L?.words)return;sound?.unlock?.();
 const r=NJ.check(prob,answerInput.value);
 if(r.empty){say('Type a number in the answer box.');answerInput.focus();return}
 if(r.ok){
  const first=tries===0&&!hint;
  NJ.record(model,prob,{wrong:wrongs,hint,ms:Date.now()-started,at:Date.now()});
  if(!first)lvl.first=false;lvl.wrong.push(...wrongs);lvl.done.push(prob);lvl.pos=prob.end;lvl.step++;
  if(first&&me)me.stars++;
  writeSaved();
  state='run';hint=false;trail=[];marks=[];
  const last=lvl.step>=lvl.steps||lvl.pos===lvl.goal,yes=first?'Yes!':'You got it!';
  if(L.frames){planFramesStep();say(`${yes} Watch ${heroName()} ${prob.op==='add'?'throw':'bust'} ${prob.hops}.`)}else{planStep();say(`${yes} Watch ${heroName()} hop ${prob.hops}.`)}
  if(last){if(L.frames)planFramesFinish();else planFinish()}else queue.push({type:'wait',dur:0,start:newProblem});
  updateHud();return;
 }
 tries++;wrongs.push(r.value);state='fall';hint=false;trail=[];
 if(L.frames)planFramesFall(r.value,framesMessage(r.value));else planFall(r.value,fallMessage(r.value));
 updateHud();say('Let’s see where that goes…');
}
function fallMessage(v){
 const kind=NJ.mistake(prob,v),s=prob.start;
 const help=tries>=2||(support.level===2&&tries>=1)?' Follow the dashed arcs and count.':'';
 if(kind==='wrong-way')return (prob.op==='add'?'Oops, wrong way! + means hop forward.':'Oops, wrong way! − means hop back.')+help;
 if(kind==='gave-landing')return `${prob.end} is where the hops land. How many hops does it take?`+help;
 if(kind==='off-by-one')return 'So close! Count the jumps, not the platforms.'+help;
 if(prob.blank==='b')return `${v} hops from ${s} lands on ${s+v}. We need to reach ${prob.end}.`+help;
 if(v>L.max)return `${v} isn't on this number line!`+help;
 return `That was ${Math.abs(v-s)} ${Math.abs(v-s)===1?'hop':'hops'}. We need ${prob.b}!`+help;
}
function shake(){const f=$('sky-problem');f.classList.remove('shake');void f.offsetWidth;f.classList.add('shake');clearTimeout(shakeTimer);shakeTimer=setTimeout(()=>f.classList.remove('shake'),450)}
function showHint(){
 if(L?.words){peekWord();return}
 if(state!=='ask')return;hint=true;
 say(L.frames?(prob.op==='add'?`Count the dotted spots after ${prob.start}.`:'Count the marked blocks.'):`Count each hop from ${prob.start}${prob.blank==='b'?' to '+prob.end:''}.`);
 updateHud();answerInput.focus();
}

// Counted hops to the answer and a pause there. The next problem starts from that platform.
function planStep(){
 NJ.path(prob).forEach((n,k)=>queue.push({type:'hop',obj:leo,to:spot(n),dur:.5,h:70,count:k+1}));
 queue.push({type:'wait',dur:.9,start:()=>{glow=prob.end;sound?.effect?.('pickup');say(`${NJ.text(prob,true)}!`)}});
}
// The last problem landed on the goal: onto the flag platform and up the flagpole.
function planFinish(){
 const left=L.side==='left';
 queue.push({type:'hop',obj:leo,to:{x:left?L.flagLeft+L.flagW-40:L.flagLeft+40,y:L.top},dur:.4,h:60});
 queue.push({type:'hop',obj:leo,to:{x:L.poleX+(left?23:-23),y:L.top-110},dur:.45,h:80});
 queue.push({type:'climb',obj:leo,dur:1.1});
 queue.push({type:'wait',dur:1.3,start:()=>{sound?.effect?.('win');say(`${levelText()} · You reached the flag!`);burst(L.poleX,L.top-225,90,null)}});
 queue.push({type:'wait',dur:0,start:finishLevel});
}
// The whole level as one sum, like 2 + 3 + 4 + 1 = 10.
function levelText(){if(L.words)return wordLevelText();return `${lvl.start} ${lvl.done.map(p=>`${p.symbol} ${p.b}`).join(' ')} = ${lvl.pos}`}
function finishLevel(){results.push({text:levelText(),first:lvl.first,wrong:lvl.wrong.slice()});if(L.words)adjustStage();saveCourse();showSolved()}
// Hop to the chosen number (counting each hop), then that platform crumbles into the water or lava.
// A number past the end of the line ends with a leap into the gap after the last platform.
function planFall(v,message){
 const s=prob.start,target=prob.blank==='b'?s+v:v,dir=Math.sign(target-s),off=target>L.max,last=off?L.max:target;
 let k=0;
 for(let i=s+dir;dir&&(dir>0?i<=last:i>=last);i+=dir)queue.push({type:'hop',obj:leo,to:spot(i),dur:.42,h:70,count:++k,bad:true});
 if(off)queue.push({type:'hop',obj:leo,to:{x:L.x(L.max)+L.S/2,y:L.top+30},dur:.45,h:70,count:++k,bad:true});
 else queue.push({type:'shake',dur:.55,start:()=>{drop={i:last,y:0,sx:0};sound?.effect?.('bump')}});
 planSplash(message);
}
// He falls with whatever crumbled, splashes into the water or lava, and comes back to try again.
function planSplash(message){
 queue.push({type:'fall',obj:leo,dur:.8,start:()=>sound?.effect?.('hurt')});
 queue.push({type:'wait',dur:1,start:()=>{burst(leo.x,L.liquid,26,L.castle?['#ff8a3d','#ffd34d','#e2401f']:['#a9dceb','#ffffff','#7cc3d6']);say(L.castle?'Ouch, hot lava!':'Splash!')}});
 queue.push({type:'wait',dur:0,start:()=>respawn(message)});
}
function respawn(message){
 if(L.words){wordRespawn(message);return}
 drop=null;trail=[];blink=1;leo=startSpot();if(L.frames)resetFrames();
 if(tries>=2||(support.level===2&&tries>=1))hint=true;
 state='ask';updateHud();shake();say(message);answerInput.value='';answerInput.focus();
}
function burst(x,y,n,colors){
 colors=colors||['#e53e35','#f8bd40','#326fc3','#78a75d','#f0a6cc'];
 for(let i=0;i<n;i++)confetti.push({x,y,vx:(Math.random()-.5)*(n>40?420:220),vy:-120-Math.random()*(n>40?260:200),r:Math.random()*6,spin:(Math.random()-.5)*12,c:colors[i%colors.length],life:n>40?9:1.2});
}
function tick(dt){
 clock+=dt;blink=Math.max(0,blink-dt);
 for(const c of confetti){c.x+=c.vx*dt;c.y+=c.vy*dt;c.vy+=260*dt;c.r+=c.spin*dt;c.life-=dt}
 confetti=confetti.filter(c=>c.life>0&&c.y<1200);
 while(true){
  if(!seg){
   if(!queue.length)return;
   seg=queue.shift();seg.t=0;const o=seg.obj;if(o)seg.from={x:o.x,y:o.y};
   if(seg.type==='hop'||seg.type==='walk')o.face=Math.sign(seg.to.x-seg.from.x)||o.face;
   if(seg.count&&seg.type==='hop'){sound?.effect?.('jump');seg.arc={x1:seg.from.x,x2:seg.to.x,k:0,n:seg.count,bad:!!seg.bad};trail.push(seg.arc)}
   if(seg.type==='climb')o.face=L.side==='left'?-1:1;
   if(seg.type==='throw'){seg.from={x:leo.x+22,y:leo.y-66};seg.ball={...seg.from}}
   seg.start?.();
  }
  const used=Math.min(dt,seg.dur-seg.t);seg.t+=used;dt-=used;
  const k=seg.dur>0?seg.t/seg.dur:1,o=seg.obj;
  if(seg.type==='hop'){o.x=lerp(seg.from.x,seg.to.x,k);o.y=lerp(seg.from.y,seg.to.y,k)-Math.sin(Math.PI*k)*seg.h;if(seg.arc)seg.arc.k=k}
  if(seg.type==='walk'){o.x=lerp(seg.from.x,seg.to.x,k);o.y=lerp(seg.from.y,seg.to.y,k)-(k<1?Math.abs(Math.sin(seg.t*14))*4:0)}
  if(seg.type==='climb'){o.y=lerp(seg.from.y,L.top-180,k);flagRise=k}
  if(seg.type==='shake'&&drop)drop.sx=Math.sin(seg.t*55)*3;
  if(seg.type==='fall'){o.y=seg.from.y+k*k*(L.liquid+40-seg.from.y);if(drop){drop.sx=0;drop.y=o.y-seg.from.y}}
  if(seg.type==='castle')castleFlag=k;
  if(seg.type==='throw'){seg.ball.x=lerp(seg.from.x,seg.to.x,k);seg.ball.y=lerp(seg.from.y,seg.to.y,k)-Math.sin(Math.PI*k)*70;leo.y=L.ledgeTop-Math.sin(Math.PI*Math.min(1,k*3))*6}
  if(seg.type==='poof')foe.k=k;
  if(seg.type==='laugh')foe.laugh=k<1?1:0;
  if(seg.type==='open')cageK=k;
  if(seg.t<seg.dur)return;
  const done=seg;seg=null;done.end?.();
 }
}
function skip(){for(let i=0;i<5000&&['run','fall','map-walk'].includes(state);i++)tick(.05)}
function showSolved(){
 state='solved';const r=results[results.length-1];
 $('solved-title').textContent=r.text;
 $('solved-note').textContent=r.first?`⭐ Every answer on the first try${myName()?', '+myName():''}! Each one earned a star.`:`You figured it out${myName()?', '+myName():''}! Each answer right on the first try earns a star.`;
 $('next').textContent=results.length>=opts.round?'🏰 Castle cleared! →':'Back to the map →';
 $('solved').hidden=false;updateHud();$('next').focus();
}
function showRoundDone(){
 state='round';
 const first=results.filter(r=>r.first).length,total=results.length;
 $('round-title').textContent=`⭐ ${first} of ${total} on the first try`;
 $('round-note').textContent=first===total?`A perfect course! ${heroName()} is proud of you.`:first>=total/2?'Great jumping! Play again to collect even more stars.':'Every course makes you stronger. Try another one!';
 const list=$('round-list');list.textContent='';
 for(const r of results){const li=document.createElement('li');li.textContent=`${r.text}  ${r.first?'★':r.wrong.length?'✓ after trying '+r.wrong.join(', '):'✓ with a hint'}`;list.append(li)}
 $('round-done').hidden=false;updateHud();$('again').focus();
}

// ----- Ten frames -----
// One ten frame (two rows of 5) for numbers to 10, two side by side for numbers to 20.
// Adding: the frame is on a monster's belly. Taking away: it is the front of a friend's cage.
function makeFrames(max,castle,kind='foe'){
 const F=max>10?2:1,C=F>1?48:56,gap=30,fw=5*C,width=F*fw+(F-1)*gap,cx=800,top=305,left=cx-width/2;
 return {frames:true,max,castle,kind,F,C,gap,fw,cap:F*10,scale:1,viewW:VW,viewH:VH,liquid:VH-46,ground:470,cx,top,left,width,ledgeX:40,ledgeW:210,ledgeTop:230,
  cell:n=>{const f=Math.floor((n-1)/10),k=(n-1)%10;return {x:left+f*(fw+gap)+(k%5)*C+C/2,y:top+Math.floor(k/5)*C+C/2}}};
}
// The monster starts with its own red counters; the cage starts with stone blocks.
function setupFrames(){
 cells=Array(L.cap+1).fill(null);for(let n=1;n<=lvl.start;n++)cells[n]=L.kind==='foe'?'own':'block';
 marks=[];glowCells=false;foe={k:0,laugh:0};cageK=0;buddy={x:L.cx,y:L.top-34,face:-1};
}
// After a fall, the frame goes back to how it was when this problem was asked.
function resetFrames(){cells=stepCells.slice();marks=[];glowCells=false;foe.laugh=0}
// Throw at each square between the start and the target count: filling up, or busting down.
// Anything past the last square bounces off.
function planFrames(target,bad){
 const s=prob.start,dir=Math.sign(target-s);let k=0;
 if(dir>0)for(let n=s+1;n<=Math.min(target,L.cap);n++)queue.push(throwAt(n,'fill',++k,bad));
 if(dir<0)for(let n=s;n>target;n--)queue.push(throwAt(n,'bust',++k,bad));
 if(target>L.cap)queue.push(throwAt(null,'miss',++k,bad));
}
function throwAt(n,act,count,bad){
 const to=n?L.cell(n):{x:L.left+L.width+40,y:L.top-30};
 return {type:'throw',dur:.48,to,start:()=>sound?.effect?.('jump'),end:()=>{
  if(act==='fill'){cells[n]=L.kind==='foe'?'star':'block';sound?.effect?.('pickup')}
  if(act==='bust'){const was=cells[n];cells[n]=null;sound?.effect?.('break');burst(to.x,to.y,10,was==='own'?['#e53e35','#ba292b']:was==='star'?['#f8bd40','#c9961a']:['#9c96a8','#7d778a','#c8c2d2'])}
  if(act==='miss'){sound?.effect?.('bump');burst(to.x,to.y,12,['#f8bd40','#ffe36e'])}
  if(n)marks.push({n,count,bad});
 }};
}
function planFramesStep(){
 planFrames(prob.end,false);
 queue.push({type:'wait',dur:1,start:()=>{glowCells=true;sound?.effect?.('pickup');say(`${NJ.text(prob,true)}!`)}});
}
// The frame is full (the monster is beaten) or empty (the cage opens).
function planFramesFinish(){
 const land={x:L.cx-130,y:L.ground},foeLevel=L.kind==='foe';
 if(foeLevel){
  queue.push({type:'poof',dur:.8,start:()=>{sound?.effect?.('stomp');say(`${levelText()} · The ${L.castle?'boss':'monster'} is beaten!`)},end:()=>burst(L.cx,L.top,60,null)});
  queue.push({type:'hop',obj:leo,to:land,dur:.7,h:110});
 }else{
  queue.push({type:'open',dur:.8,start:()=>{sound?.effect?.('grow');say(`${levelText()} · The cage opens!`)}});
  queue.push({type:'hop',obj:buddy,to:{x:L.cx+60,y:L.ground},dur:.6,h:80});
  queue.push({type:'hop',obj:leo,to:land,dur:.7,h:110});
 }
 queue.push({type:'hop',obj:leo,to:land,dur:.45,h:90});
 if(!foeLevel)queue.push({type:'hop',obj:buddy,to:{x:L.cx+60,y:L.ground},dur:.45,h:70});
 queue.push({type:'wait',dur:1.3,start:()=>{sound?.effect?.('win');say(foeLevel?`${levelText()} · You beat the ${L.castle?'boss':'monster'}!`:`${levelText()} · Your friend is free!`);burst(L.cx,L.top-60,90,null)}});
 queue.push({type:'wait',dur:0,start:finishLevel});
}
// A wrong answer throws that many, the monster laughs (or the lock holds), then his ledge crumbles.
function planFramesFall(v,message){
 planFrames(prob.blank==='b'?prob.start+v:v,true);
 queue.push({type:'laugh',dur:.9,start:()=>say(L.kind==='foe'?`The ${L.castle?'boss':'monster'} laughs!`:'The lock holds tight!')});
 queue.push({type:'shake',dur:.55,start:()=>{drop={i:'ledge',y:0,sx:0};sound?.effect?.('bump')}});
 planSplash(message);
}
function framesMessage(v){
 const kind=NJ.mistake(prob,v),s=prob.start,add=prob.op==='add',target=prob.blank==='b'?s+v:v,d=Math.abs(target-s);
 const help=tries>=2||(support.level===2&&tries>=1)?(add?' Count the dotted spots.':' Count the marked blocks.'):'';
 if(kind==='gave-landing')return `${prob.end} is how many in all. How many more is that?`+help;
 if(target>L.cap)return `${target} won't fit in ${L.F>1?'these ten frames':'the ten frame'}!`+help;
 if(target===s)return `That's what we started with. We need to ${add?'put in':'take away'} ${prob.b}!`+help;
 if(add&&target<s)return 'Oops! + means put more in.'+help;
 if(!add&&target>s)return (L.kind==='foe'?'Oops! − means take some away.':'Oops, more blocks! − means take some away.')+help;
 if(kind==='off-by-one')return 'So close! Count each one as it lands.'+help;
 if(prob.blank==='b')return `${v} more makes ${target}. We need ${prob.end}.`+help;
 return add?`That put in ${d}. We need to put in ${prob.b}!`+help:`That took away ${d}. We need to take away ${prob.b}!`+help;
}

// ----- Who's playing? -----
// A card per player (character, name, stars) and a form to add one or change a name or character.
function openPlayers(){editing=NJ.roster(family).length?null:'new';removeArmed=false;if(editing==='new'){$('player-name').value='';pickedHero='leo'}renderPlayers();if(!$('players').open)$('players').showModal()}
function renderPlayers(){
 const all=NJ.roster(family),form=editing!==null,list=$('player-list'),p=form&&editing!=='new'?family.players[editing]:null;
 $('players-title').textContent=form?(p?`Change ${p.name||'this player'}`:all.length?'New player':'Welcome! Who’s playing?'):'Who’s playing?';
 list.hidden=form;$('add-player').hidden=form;$('close-players').hidden=form||!me;$('player-edit').hidden=!form;list.textContent='';
 for(const q of all){
  const row=document.createElement('div');row.className='player-row';
  const b=document.createElement('button');b.type='button';b.className='player-card'+(q===me?' current':'');
  const name=document.createElement('span');name.className='player-name';name.textContent=q.name||'No name yet';
  const stars=document.createElement('span');stars.className='player-stars';stars.textContent=`⭐ ${q.stars}`;
  b.append(portrait(q.hero),name,stars);b.onclick=()=>choosePlayer(q.id);
  const e=document.createElement('button');e.type='button';e.className='player-change';e.textContent='✎';e.setAttribute('aria-label',`Change ${q.name||'this player'}`);e.onclick=()=>editPlayer(q.id);
  row.append(b,e);list.append(row);
 }
 if(!form)return;
 $('cancel-player').hidden=!all.length;$('remove-player').hidden=!p;$('remove-player').textContent=removeArmed?'Click again to remove':'Remove player';
 $('save-player').textContent=p?'Save':'▶ Let’s play!';
 const choices=$('hero-choices');choices.textContent='';
 for(const h of NJ.heroes){
  const b=document.createElement('button');b.type='button';b.className='hero-choice';b.setAttribute('aria-pressed',String(h.id===pickedHero));
  const t=document.createElement('span');t.textContent=h.name;b.append(portrait(h.id,80),t);b.onclick=()=>{pickedHero=h.id;renderPlayers()};choices.append(b);
 }
}
function editPlayer(id){
 editing=id;removeArmed=false;const p=id==='new'?null:family.players[id];
 $('player-name').value=p?.name||'';pickedHero=p?.hero||'leo';$('player-note').textContent='';renderPlayers();$('player-name').focus();
}
function choosePlayer(id){const p=family.players[id];if(!p||p.deleted)return;if(!p.name){editPlayer(id);return}if(p!==me)usePlayer(p);$('players').close()}
function savePlayer(){
 const name=$('player-name').value.trim().slice(0,20);
 if(!name){$('player-note').textContent='Type a name first.';$('player-name').focus();return}
 if(editing==='new'){
  const p=NJ.player({name,hero:pickedHero,created:Date.now()},NJ.newId());family.players[p.id]=p;
  editing=null;usePlayer(p);touch(p);$('players').close();openSettings();return;
 }
 const p=family.players[editing];if(!p)return;p.name=name;p.hero=pickedHero;touch(p);editing=null;
 if(!me){choosePlayer(p.id);return}
 updateHud();renderPlayers();
}
// Removing takes two clicks. The player stays as a small "removed" note so other devices remove them too.
function removePlayer(){
 const p=family.players[editing];if(!p)return;
 if(!removeArmed){removeArmed=true;renderPlayers();return}
 family.players[p.id]={id:p.id,deleted:true,changes:p.changes+1};keepLocal();pushShared();
 if(me===p){me=null;newRound()}
 openPlayers();
}

function typeDigit(d){if(state!=='ask')return;if(d==='back')answerInput.value=answerInput.value.slice(0,-1);else if(answerInput.value.length<2)answerInput.value+=d;answerInput.focus()}
function openSettings(){
 const w=opts.words;
 for(const [name,value] of [['mode',opts.mode],['op',opts.op],['max',String(opts.max)],['round',String(opts.round)],['wstage',String(w.stage)],['wsource',w.source]])document.querySelectorAll(`input[name="${name}"]`).forEach(r=>{r.checked=r.value===value});
 document.querySelectorAll('input[name="wskill"]').forEach(c=>{c.checked=w.skills.includes(c.value)});
 $('word-list').value=me?.words||'';showSettingsParts();
 $('settings').showModal();
}
// Only the choices for the chosen game are shown.
function showSettingsParts(){
 const mode=document.querySelector('input[name="mode"]:checked')?.value||opts.mode;
 document.querySelectorAll('[data-for]').forEach(el=>{el.hidden=!el.dataset.for.split(' ').includes(mode)});
}
function applySettings(){
 const pick=name=>document.querySelector(`input[name="${name}"]:checked`)?.value;
 const skills=[...document.querySelectorAll('input[name="wskill"]:checked')].map(c=>c.value);
 opts=NJ.settings({mode:pick('mode'),op:pick('op'),max:pick('max'),round:pick('round'),words:{stage:pick('wstage'),source:pick('wsource'),skills}});
 if(me)me.words=$('word-list').value.slice(0,3000);
 model=models[opts.mode];showMode();startOver();
}
// The two games share the stars and settings; each keeps its own place on the map.
function setMode(mode){if(mode===opts.mode&&scene==='map')return;opts=NJ.settings({...opts,mode});model=models[opts.mode];showMode();newRound(me?savedCourse(me,opts):[]);saveCourse()}
function showMode(){
 for(const m of NJ.modes){const b=$('mode-'+m);b.setAttribute('aria-pressed',String(m===opts.mode));b.classList.toggle('primary',m===opts.mode)}
 if(opts.mode==='spell'||opts.mode==='grammar'){
  $('math-tip').textContent=opts.mode==='spell'?'Listen to the word (press 🔊 to hear it again), then hop on its letters in order: tap a letter or type it. A wrong letter crumbles, and that tile is gone for the next try. 💡 Peek shows the word for a moment. The last level on the map is the lava castle.':
   'Read the sentence (press 🔊 to hear it), then hop on the right answer: tap it, or type its number. A wrong answer crumbles, and that tile is gone for the next try. The last level on the map is the lava castle.';
  $('hint').textContent=opts.mode==='spell'?'💡 Peek':'💡 Hint';
  canvas.setAttribute('aria-label',opts.mode==='spell'?'Platforms with letter tiles. Hop on the letters of the word in order.':'Platforms with answer tiles. Hop on the right one.');
  return;
 }
 $('math-tip').textContent=opts.mode==='frames'?
  'A ten frame has two rows of 5 squares. Adding: throw star balls into the ten frame on the monster. Taking away: bust blocks off your friend\u2019s cage. Type the answer, tap a number button, or tap the square where the count ends. A wrong answer still throws that many, and the ledge crumbles. The last level on the map is the lava castle.':
  'Each platform is a number. Each gap is one hop. Type the answer, tap a number button, or tap the platform where the answer lands. A wrong answer hops to that number, and the platform crumbles. The last level on the map is the lava castle.';
 $('hint').textContent=opts.mode==='frames'?'💡 Show the counting':'💡 Show the hops';
 canvas.setAttribute('aria-label',opts.mode==='frames'?'A hero on a ledge above a monster or a caged friend that wears one or two ten frames.':'A number line made of platforms. The hero stands on the starting number; the flagpole is at the end.');
}
// Grown-ups' report: what the practice memory and the learning model have found.
function openReport(){
 if(!me){openPlayers();return}
 const words=isWords(),WJm=window.WordJump,r=words?WJm.report(model,opts.mode,WJm.pool(opts.mode,opts.words,wordStage(),me.words)):NJ.report(model,opts),box=$('report-body'),name=MODE_NAMES[opts.mode].toLowerCase();box.textContent='';resetArmed=false;
 const kindName=k=>words?(WJm.mistakeNames[k]||WJm.subName[k]||k):NJ.mistakeName(k,opts.mode),things=opts.mode==='spell'?'words':opts.mode==='grammar'?'sentences':'problems';
 $('report-title').textContent=`Practice report · ${me.name} · ${MODE_NAMES[opts.mode]}`;$('reset-memory').textContent=`Erase ${me.name}’s ${name} memory`;
 const add=(tag,text,cls)=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;box.append(e);return e};
 const list=items=>{const ul=add('ul','');for(const t of items){const li=document.createElement('li');li.textContent=t;ul.append(li)}};
 if(words){const st=WJm.stages.find(x=>x.id===wordStage());add('p',`Word level: ${st.name}${opts.words.stage==='auto'?' (the game moves it up or down by itself)':''}.`)}
 if(!r.tries){add('p',`No ${name} ${things} answered yet. Play a course and this page will fill in. Each player and each game keeps its own memory.`);$('report').showModal();return}
 add('p',`${r.tries} ${things} answered · ${r.firstTry}% right on the first try · ${me.stars} stars`);
 add('h3',`Trickiest ${things}`);
 if(r.tricky.length)list(r.tricky.map(f=>`${f.text} · missed ${f.missed} of ${f.seen}${f.answers.length?' · answered '+f.answers.join(', '):''}${f.usual?' · '+kindName(f.usual).toLowerCase():''}`));else add('p','None missed yet.');
 const kinds=Object.entries(r.mistakes).sort((a,b)=>b[1]-a[1]);
 if(kinds.length){add('h3','Kinds of mistakes');list(kinds.map(([k,n])=>`${kindName(k)}: ${n}`))}
 add('h3','What the learning model has noticed');
 if(r.learning)add('p',`Still learning. It starts to spot patterns after 12 ${things} (${model.n} so far).`);
 else if(!r.patterns.length)add('p','Nothing stands out yet: these kinds of problems all look about equally hard.');
 else list(r.patterns.map(p=>`${p.name[0].toUpperCase()+p.name.slice(1)}: ${p.weight>0?'harder':'easier'} than usual (${p.weight>0?'+':''}${p.weight.toFixed(2)})`));
 add('h3','Coming up more often');
 list(r.focus.map(f=>`${f.text} · ${Math.round(f.chance*100)}% chance of a miss${f.seen?'':' (predicted, not tried yet)'}`));
 add('p',`Trickier ${things} come up more often and start with a tip. After two misses, ${words?'the next right tile glows':`the ${opts.mode==='frames'?'counting helpers appear':'hops appear'}`} after one wrong answer. The castle asks the trickiest ones. Each player has their own memory for each game. Grades are never shown to the player.`,'report-note');
 $('report').showModal();
}
function resetMemory(){
 if(!resetArmed){resetArmed=true;$('reset-memory').textContent='Click again to erase';return}
 models[opts.mode]=model=isWords()?window.WordJump.learner(null,opts.mode):NJ.learner(null);writeSaved();openReport();
}

// ----- Drawing -----
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function rounded(x,y,w,h,r,fill,line){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(line){ctx.lineWidth=3;ctx.strokeStyle=line;ctx.stroke()}}
function label(t,x,y,size,color){ctx.fillStyle=color;ctx.font=`800 ${size}px system-ui,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,x,y)}
// Super L.E.O., copied from character() in game.js so this page does not load the level builder.
function character(x,y){
 rect(x+5,y,14,3,'#e53e35');rect(x+3,y+3,18,4,'#e53e35');rect(x+17,y+5,7,3,'#ba292b');
 rect(x+4,y+8,5,8,'#613d2b');rect(x+9,y+8,12,10,'#ffcf9a');rect(x+20,y+11,4,4,'#ffcf9a');
 rect(x+17,y+9,2,4,'#26343c');rect(x+13,y+14,9,3,'#613d2b');
 rect(x+3,y+18,19,7,'#df3c35');rect(x,y+20,4,5,'#ffcf9a');rect(x+22,y+20,4,5,'#ffcf9a');
 rect(x+7,y+18,3,8,'#326fc3');rect(x+17,y+18,3,8,'#326fc3');rect(x+7,y+23,13,4,'#326fc3');
 rect(x+8,y+22,2,2,'#ffda67');rect(x+17,y+22,2,2,'#ffda67');
 rect(x+5,y+26,7,3,'#24549b');rect(x+15,y+26,7,3,'#24549b');rect(x+3,y+28,9,3,'#513b32');rect(x+15,y+28,10,3,'#513b32');
}
// Princess Blyth in the same blocky side view as Super L.E.O. (26 by 31, facing right, no outline):
// gold tiara, long auburn hair, a pointed elf ear that pokes up out of her hair, and a long green gown
// with puffed sleeves and a gold sash.
function princess(x,y){
 const hair='#b0502a',dark='#8a3a1e',skin='#fcc8a0',ear='#f6bf95',inner='#e0987a';
 rect(x+10,y,2,2,'#f8d040');rect(x+14,y-1,2,3,'#f8d040');rect(x+18,y,2,2,'#f8d040');rect(x+10,y+2,10,2,'#f8d040');rect(x+14,y+2,2,1,'#60d0f0');
 rect(x+6,y+4,15,4,hair);rect(x+3,y+6,7,13,hair);rect(x+1,y+10,4,10,hair);rect(x+3,y+11,1,7,dark);rect(x+6,y+13,1,5,dark);
 rect(x+10,y+8,11,10,skin);rect(x+20,y+11,3,3,skin);rect(x+11,y+7,10,2,hair);rect(x+18,y+9,3,1,hair);
 rect(x+9,y+9,3,5,ear);rect(x+8,y+7,3,3,ear);rect(x+7,y+5,2,3,ear);rect(x+6,y+3,2,2,ear);rect(x+5,y+1,2,2,ear);
 rect(x+10,y+10,1,3,inner);rect(x+9,y+8,1,2,inner);rect(x+8,y+6,1,2,inner);
 rect(x+17,y+10,2,3,'#26343c');rect(x+19,y+10,1,1,'#26343c');rect(x+15,y+14,3,2,'#f49aa8');rect(x+18,y+16,3,1,'#c8405e');
 rect(x+6,y+18,14,5,'#2f8a3e');rect(x+3,y+18,4,4,'#6cc46a');rect(x+19,y+18,4,4,'#6cc46a');rect(x,y+20,4,4,skin);rect(x+22,y+20,4,4,skin);
 rect(x+12,y+19,2,2,'#60d0f0');rect(x+6,y+23,14,1,'#f8d040');
 // A long gown down to the ground (the family's choice), flaring out at the hem.
 rect(x+5,y+24,16,2,'#2f8a3e');rect(x+3,y+26,20,2,'#3d9e4b');rect(x+2,y+28,22,2,'#3d9e4b');rect(x+1,y+30,24,1,'#6cc46a');
}
// A character with its feet at (0,0).
function heroArt(id){if(id==='blyth')princess(-13,-31);else character(-13,-31)}
function drawHero(o,size,id=me?.hero){ctx.save();if(blink>0&&Math.floor(blink*10)%2)ctx.globalAlpha=.35;ctx.translate(o.x,o.y);ctx.scale(o.face<0?-size:size,size);heroArt(id);ctx.restore()}
// A small picture of a character for the player cards.
function portrait(id,size=64){
 const c=document.createElement('canvas');c.width=size;c.height=size;c.className='portrait';c.style.width=c.style.height=size+'px';c.setAttribute('aria-hidden','true');
 const was=ctx;ctx=c.getContext('2d');try{ctx.imageSmoothingEnabled=false;ctx.setTransform(size/38,0,0,size/38,size/2,size-3);heroArt(id)}finally{ctx=was}
 return c;
}
function cloud(x,y){ctx.fillStyle='#f6fcf2';ctx.beginPath();ctx.ellipse(x,y,46,18,0,0,7);ctx.ellipse(x+30,y-12,30,20,0,0,7);ctx.ellipse(x-26,y-6,24,14,0,0,7);ctx.fill()}
function stoneCastle(x,y,s,flag){
 // A small grey keep with two towers, a pink door and a flag that rises when cleared.
 const c='#9c96a8',d='#7d778a';
 rect(x-46*s,y-60*s,92*s,60*s,c);rect(x-58*s,y-92*s,26*s,92*s,d);rect(x+32*s,y-92*s,26*s,92*s,d);
 for(const tx of [x-58*s,x+32*s])for(let i=0;i<3;i++)rect(tx+i*9*s,y-100*s,6*s,8*s,d);
 for(let i=0;i<5;i++)rect(x-44*s+i*19*s,y-68*s,11*s,8*s,c);
 rounded(x-14*s,y-34*s,28*s,34*s,12*s,'#e8559a');rect(x-50*s,y-50*s,10*s,10*s,'#3d3550');rect(x+40*s,y-50*s,10*s,10*s,'#3d3550');
 rect(x-1.5*s,y-150*s,3*s,58*s,'#e9efe6');
 const fy=lerp(y-112*s,y-148*s,flag);ctx.fillStyle='#e8559a';ctx.beginPath();ctx.moveTo(x+1.5*s,fy);ctx.lineTo(x+36*s,fy+11*s);ctx.lineTo(x+1.5*s,fy+22*s);ctx.closePath();ctx.fill();
}
function tree(x,y){rect(x-4,y-8,8,16,'#7a5636');ctx.fillStyle='#4f9a58';ctx.beginPath();ctx.arc(x,y-20,18,0,7);ctx.fill();ctx.fillStyle='#64b06b';ctx.beginPath();ctx.arc(x-5,y-25,9,0,7);ctx.fill()}
function drawMap(){
 const m=mapSpots(),done=results.length;
 rect(0,0,VW,VH,'#7cc3d6');ctx.strokeStyle='#a9dceb';ctx.lineWidth=3;
 for(let i=0;i<14;i++){const wx=(i*157+clock*10)%(VW+60)-30,wy=40+(i*83)%480;ctx.beginPath();ctx.arc(wx,wy,10,Math.PI*1.1,Math.PI*1.9);ctx.stroke()}
 // The island: sand edge, then grass.
 for(const [fill,grow] of [['#f0dca0',0],['#9ccf7a',-22]]){ctx.fillStyle=fill;ctx.beginPath();
  for(const [x,y,rx,ry] of [[300,360,280,170],[620,370,320,170],[900,340,260,190],[1040,300,140,170],[640,220,360,120],[200,440,170,95]]){ctx.moveTo(x+rx+grow,y);ctx.ellipse(x,y,Math.max(10,rx+grow),Math.max(10,ry+grow),0,0,7)}ctx.fill()}
 ctx.fillStyle='#b8dc95';for(const [x,y] of [[180,250],[720,150],[1000,180]]){ctx.beginPath();ctx.ellipse(x,y+30,70,40,0,Math.PI,0);ctx.fill()}
 for(const [x,y] of [[160,330],[330,470],[560,330],[700,520],[860,320],[1110,440],[420,170],[880,140],[260,200],[1010,520]])tree(x,y);
 // Lava moat around the castle.
 const c=m[m.length-1];ctx.fillStyle='#e2401f';ctx.beginPath();ctx.ellipse(c.x,c.y+12,105,34,0,0,7);ctx.fill();ctx.fillStyle='#ff8a3d';ctx.beginPath();ctx.ellipse(c.x,c.y+12,92,26,0,0,7);ctx.fill();
 for(let i=0;i<4;i++){const a=clock*1.5+i*1.6;ctx.fillStyle='#ffd34d';ctx.beginPath();ctx.arc(c.x+Math.cos(a)*70,c.y+12+Math.sin(a)*16,3+Math.sin(clock*4+i)*1.5,0,7);ctx.fill()}
 // The path between spots.
 ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#e8cf96';ctx.lineWidth=24;ctx.beginPath();m.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();
 ctx.strokeStyle='#c9a86a';ctx.lineWidth=5;ctx.setLineDash([2,14]);ctx.beginPath();m.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();ctx.setLineDash([]);ctx.lineCap='butt';
 rounded(m[0].x-30,m[0].y-16,60,32,16,'#fff7e5','#326fc3');label('START',m[0].x,m[0].y+1,13,'#326fc3');
 for(let i=1;i<m.length;i++){
  const p=m[i],r=results[i-1],next=i===done+1;
  if(i===m.length-1){stoneCastle(p.x,p.y+6,1.15,done>=opts.round?castleFlag:0);if(next&&state==='map'){ctx.strokeStyle='#ffd34d';ctx.lineWidth=4;ctx.beginPath();ctx.arc(p.x,p.y-40,80+Math.sin(clock*5)*4,0,7);ctx.stroke()}continue}
  const bg=r?(r.first?'#ffe36e':'#cfe8c0'):'#fff7e5',line=next?'#326fc3':r?'#c9961a':'#ba8550',pulse=next?Math.sin(clock*5)*3:0;
  rounded(p.x-26-pulse,p.y-26-pulse,52+2*pulse,52+2*pulse,12,bg,line);
  label(r?(r.first?'★':'✓'):String(i),p.x,p.y+1,r?28:24,r?'#8a6a10':'#253a36');
 }
 drawHero({x:hero.x,y:hero.y-14,face:hero.face},1.5);
 for(const k of confetti){ctx.save();ctx.translate(k.x,k.y);ctx.rotate(k.r);rect(-4,-2,8,4,k.c);ctx.restore()}
}
function pillar(i){
 const P=L.P,dx=drop?.i===i?drop.sx:0,x=L.x(i)-P/2+dx,y=L.top+(drop?.i===i?drop.y:0),h=L.viewH-L.top,pv=preview();
 if(L.castle){rect(x,y,P,h,'#8a8494');rect(x+P-6,y,6,h,'#6f6a7a');rect(x,y,P,9,'#b3adbd');for(let r=0;r<6;r++)rect(x+(r%2?P/2:0),y+62+r*22,2,22,'#6f6a7a')}
 else{rect(x,y,P,h,'#b99469');rect(x+P-6,y,6,h,'#a7835b');rect(x,y,P,9,'#78a75d');rect(x+6,y+70,6,4,'#cdaa80');rect(x+P-18,y+96,5,4,'#98764f')}
 let bg='#fff7e5',bd='#ba8550';
 if(i===prob.start&&state==='ask'){bg='#e4efff';bd='#326fc3'}
 if(pv===i){bg='#ffe9a8';bd='#df9b31'}
 if(drop?.i===i){bg='#ffd2cc';bd='#d16862'}
 if(glow===i){bg='#ffe36e';bd='#c9961a'}
 const w=Math.max(36,P-6);rounded(L.x(i)-w/2+dx,y+20,w,36,9,bg,bd);label(String(i),L.x(i)+dx,y+39,25,'#253a36');
 if(glow===i){ctx.fillStyle='#f8bd40';for(let k=0;k<5;k++){const a=clock*2+k*1.26;ctx.beginPath();ctx.arc(L.x(i)+Math.cos(a)*34,y-30+Math.sin(a)*18,4,0,7);ctx.fill()}}
}
function flagPlatform(){
 const x=L.flagLeft,y=L.top,h=L.viewH-y,px=L.poleX,poleTop=y-230;
 if(L.castle){rect(x,y,L.flagW,h,'#8a8494');rect(x,y,L.flagW,9,'#b3adbd')}else{rect(x,y,L.flagW,h,'#b99469');rect(x+L.flagW-6,y,6,h,'#a7835b');rect(x,y,L.flagW,9,'#78a75d')}
 rect(px-9,y-10,18,10,'#5d7f63');rect(px-3,poleTop,6,220,'#e9efe6');rect(px+1,poleTop,2,220,'#c7d2c4');
 ctx.fillStyle='#f8bd40';ctx.beginPath();ctx.arc(px,poleTop-4,8,0,7);ctx.fill();
 const fy=lerp(y-50,poleTop+6,flagRise),d=L.side==='left'?-1:1;
 ctx.fillStyle='#e8559a';ctx.beginPath();ctx.moveTo(px+3*d,fy);ctx.lineTo(px+56*d,fy+18);ctx.lineTo(px+3*d,fy+36);ctx.closePath();ctx.fill();label('★',px+20*d,fy+19,16,'#fff7e5');
}
// Number-line arcs, one per hop. Hints are dashed blue; his own hops draw as he goes
// (orange for a right answer, red for a wrong one).
function arc(x1,x2,k,text,style){
 const y=L.top-6,steps=24,color=style==='hint'?'#326fc3':style==='bad'?'#d16862':style==='done'?'#e8c98a':'#df9b31';ctx.save();ctx.lineWidth=style==='done'?3:4;ctx.strokeStyle=color;if(style==='hint')ctx.setLineDash([8,7]);
 ctx.beginPath();for(let s=0;s<=steps*k;s++){const t=s/steps,px=lerp(x1,x2,t),py=y-Math.sin(Math.PI*t)*L.S*.55;s?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.stroke();ctx.restore();
 if(k>=.5&&style!=='done'){const mx=(x1+x2)/2,my=y-L.S*.55-16;ctx.fillStyle=color;ctx.beginPath();ctx.arc(mx,my,14,0,7);ctx.fill();label(text,mx,my+1,16,'#fff')}
}
function liquid(){const W=L.viewW,H=L.viewH;if(L.castle){rect(0,L.liquid,W,H-L.liquid,'#e2401f');rect(0,L.liquid,W,6,'#ff8a3d');for(let i=0;i<12;i++){const bx=(i*137+clock*20)%W,by=L.liquid+10+Math.abs(Math.sin(clock*2+i))*20;ctx.fillStyle='#ffd34d';ctx.beginPath();ctx.arc(bx,by,4,0,7);ctx.fill()}}else{rect(0,L.liquid,W,H-L.liquid,'#7cc3d6');rect(0,L.liquid,W,5,'#a9dceb')}}
// Castle bricks and torches, or clouds and hills. y is the platform line.
function backdrop(W,y){
 if(L.castle){
  rect(0,0,W,L.viewH,'#3d3550');for(let r=0;r*28<y;r++)for(let c=0;c*64<W+64;c++)rect(c*64+(r%2?32:0),r*28,60,24,'#463d5c');
  for(const tx of [W*.2,W*.5,W*.8]){rect(tx-4,y-210,8,26,'#6f6a7a');ctx.fillStyle=Math.sin(clock*9+tx)>0?'#ffb13d':'#ff8a3d';ctx.beginPath();ctx.ellipse(tx,y-220,8,13+Math.sin(clock*12+tx)*2,0,0,7);ctx.fill()}
 }else{
  for(let i=0;i<6;i++)cloud(((i*260+clock*(6+i%3*4))%(W+300))-150,y-250+(i%3)*50);
  ctx.fillStyle='#eaf7ed';for(let i=0;i<8;i++){ctx.beginPath();ctx.ellipse(i*W/7,y+30,150,120,0,0,7);ctx.fill()}
 }
}
function drawLevel(){
 const W=L.viewW;
 backdrop(W,L.top);
 liquid();
 for(let i=0;i<=L.max;i++)if(drop?.i!==i)pillar(i);
 flagPlatform();
 if(hint&&state==='ask'){let from=prob.start;NJ.path(prob).forEach((n,k)=>{arc(L.x(from),L.x(n),1,String(k+1),'hint');from=n})}
 for(const a of doneArcs)arc(a.x1,a.x2,1,'','done');
 for(const a of trail)arc(a.x1,a.x2,a.k,String(a.n),a.bad?'bad':'good');
 if(drop)pillar(drop.i);
 drawHero(leo,HERO);
 // A crumbling platform and a falling hero sink below the water or lava line.
 if(state==='fall'&&leo.y>L.liquid-10)liquid();
 for(const c of confetti){ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.r);rect(-4,-2,8,4,c.c);ctx.restore()}
}
// ----- Ten frames drawing -----
function starBall(x,y,r){ctx.fillStyle='#c9961a';ctx.beginPath();ctx.arc(x,y+2,r,0,7);ctx.fill();ctx.fillStyle='#f8bd40';ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();label('★',x,y+1,r*1.1,'#fff7e5')}
function counter(x,y,r){ctx.fillStyle='#ba292b';ctx.beginPath();ctx.arc(x,y+2,r,0,7);ctx.fill();ctx.fillStyle='#e53e35';ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();ctx.fillStyle='#f28b84';ctx.beginPath();ctx.arc(x-r*.35,y-r*.35,r*.28,0,7);ctx.fill()}
function stone(x,y,s){rect(x-s/2,y-s/2,s,s,'#7d778a');rect(x-s/2,y-s/2,s-5,s-5,'#a7a1b3');rect(x-s/2+5,y-s/2+5,s*.3,4,'#c8c2d2');ctx.strokeStyle='#6f6a7a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+s*.1,y-s/2+2);ctx.lineTo(x,y);ctx.lineTo(x+s*.2,y+s*.25);ctx.stroke()}
// The frames themselves, what is in each square, the counting dots and the helpers.
function tenFrames(window){
 const C=L.C,pv=preview(),s=prob.start;
 for(let f=0;f<L.F;f++){const x=L.left+f*(L.fw+L.gap);rounded(x-8,L.top-8,L.fw+16,2*C+16,12,'#fff7e5','#253a36')}
 for(let n=1;n<=L.cap;n++){
  const {x,y}=L.cell(n),c=cells[n];
  rect(x-C/2+3,y-C/2+3,C-6,C-6,window&&c!=='block'?'#cfeaf0':'#fffdf6');
  if(window&&c!=='block')for(let b=-1;b<=1;b++)rect(x+b*C*.25-2,y-C/2+3,4,C-6,'#8a8494');
  ctx.strokeStyle='#253a36';ctx.lineWidth=3;ctx.strokeRect(x-C/2,y-C/2,C,C);
  if(c==='own')counter(x,y,C*.34);if(c==='star')starBall(x,y,C*.34);if(c==='block')stone(x,y,C-10);
  if(pv===n||glowCells&&n<=prob.end){ctx.strokeStyle=glowCells?(Math.sin(clock*8)>0?'#f8bd40':'#c9961a'):'#df9b31';ctx.lineWidth=6;ctx.strokeRect(x-C/2+4,y-C/2+4,C-8,C-8)}
 }
 if(hint&&state==='ask')for(let k=1;k<=prob.hops;k++){
  const n=prob.op==='add'?s+k:s-k+1,{x,y}=L.cell(n);ctx.save();ctx.strokeStyle='#326fc3';ctx.lineWidth=4;ctx.setLineDash([6,5]);
  if(prob.op==='add'){ctx.beginPath();ctx.arc(x,y,C*.32,0,7);ctx.stroke()}else{ctx.beginPath();ctx.moveTo(x-C*.3,y-C*.3);ctx.lineTo(x+C*.3,y+C*.3);ctx.moveTo(x+C*.3,y-C*.3);ctx.lineTo(x-C*.3,y+C*.3);ctx.stroke()}
  ctx.restore();
  if(prob.op==='add')label(String(k),x,y+1,C*.3,'#326fc3');else{ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x-C*.3,y+C*.3,11,0,7);ctx.fill();label(String(k),x-C*.3,y+C*.3+1,14,'#326fc3')}
 }
 for(const m of marks){const {x,y}=L.cell(m.n);ctx.fillStyle=m.bad?'#d16862':'#df9b31';ctx.beginPath();ctx.arc(x+C*.36,y-C*.36,12,0,7);ctx.fill();label(String(m.count),x+C*.36,y-C*.36+1,14,'#fff')}
}
// An original grumpy monster with horns, wearing the ten frame. The castle boss is red with a crown.
function drawFoe(){
 if(foe.k>=1)return;
 const cx=L.cx,bx=L.left-44,bw=L.width+88,by=L.top-96,bh=L.ground-by-6,body=L.castle?'#b8433a':'#7d55b8',dark=L.castle?'#8a2c25':'#5e3d8f',wob=foe.laugh?Math.sin(clock*32)*4:0;
 ctx.save();ctx.translate(cx,by+bh/2+wob);ctx.rotate(foe.k*3);ctx.scale(1-foe.k,1-foe.k);ctx.translate(-cx,-(by+bh/2));
 for(const fx of [cx-bw*.3,cx+bw*.3]){ctx.fillStyle=dark;ctx.beginPath();ctx.ellipse(fx,L.ground-4,46,16,0,0,7);ctx.fill()}
 ctx.fillStyle='#e9d9b0';for(const [x,d] of [[bx+50,-1],[bx+bw-50,1]]){ctx.beginPath();ctx.moveTo(x-18,by+14);ctx.lineTo(x+d*16,by-44);ctx.lineTo(x+18,by+8);ctx.closePath();ctx.fill()}
 rounded(bx,by,bw,bh,64,body);rect(bx+30,by+bh-24,bw-60,10,dark);
 for(const s of [-1,1]){ctx.fillStyle=body;ctx.beginPath();ctx.ellipse(cx+s*(bw/2+8),by+bh*.62,22,40,s*.4,0,7);ctx.fill()}
 if(L.castle){ctx.fillStyle='#f8bd40';ctx.beginPath();ctx.moveTo(cx-48,by+8);for(let i=0;i<=4;i++){ctx.lineTo(cx-48+i*24,by-(i%2?14:36))}ctx.lineTo(cx+48,by+8);ctx.closePath();ctx.fill();ctx.fillStyle='#e53e35';ctx.beginPath();ctx.arc(cx,by-14,6,0,7);ctx.fill()}
 for(const s of [-1,1]){const ex=cx+s*58,ey=by+40;ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(ex,ey,22,18,0,0,7);ctx.fill();ctx.fillStyle='#253a36';ctx.beginPath();ctx.arc(ex-7,ey+2,8,0,7);ctx.fill();
  ctx.strokeStyle=dark;ctx.lineWidth=7;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(ex-s*20,ey-30+(foe.laugh?6:0));ctx.lineTo(ex+s*20,ey-20);ctx.stroke();ctx.lineCap='butt'}
 const mw=foe.laugh?62:50,mh=foe.laugh?24:14;rounded(cx-mw,by+66,mw*2,mh,7,'#3d2350');ctx.fillStyle='#fff';
 for(let i=0;i<5;i++){const tx=cx-mw+10+i*(mw*2-20)/4;ctx.beginPath();ctx.moveTo(tx-6,by+66);ctx.lineTo(tx,by+77);ctx.lineTo(tx+6,by+66);ctx.fill()}
 tenFrames(false);ctx.restore();
}
// An original round friend; sad in the cage, happy when free.
function drawBuddy(o,happy){
 const x=o.x,y=o.y-40;ctx.fillStyle='#3e9c8e';for(const s of [-1,1]){ctx.beginPath();ctx.moveTo(x+s*16,y-30);ctx.lineTo(x+s*30,y-56);ctx.lineTo(x+s*34,y-22);ctx.fill()}
 ctx.fillStyle='#58c4b4';ctx.beginPath();ctx.arc(x,y,40,0,7);ctx.fill();ctx.fillStyle='#bfeee4';ctx.beginPath();ctx.ellipse(x,y+14,24,20,0,0,7);ctx.fill();
 for(const s of [-1,1]){ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x+s*15,y-10,11,0,7);ctx.fill();ctx.fillStyle='#253a36';ctx.beginPath();ctx.arc(x+s*15+o.face*3,y-9,6,0,7);ctx.fill()}
 ctx.strokeStyle='#253a36';ctx.lineWidth=3;ctx.beginPath();if(happy)ctx.arc(x,y+2,10,.2,Math.PI-.2);else ctx.arc(x,y+14,8,Math.PI+.3,-.3);ctx.stroke();
 ctx.fillStyle='#3e9c8e';for(const s of [-1,1]){ctx.beginPath();ctx.ellipse(x+s*16,o.y-2,12,6,0,0,7);ctx.fill()}
}
// The friend's cage: a wooden (castle: iron) box whose front is the ten frame. It lifts away when solved.
function drawCage(){
 drawBuddy(buddy,cageK>0);if(cageK>=1)return;
 const x=L.left-34,w=L.width+68,top=L.top-44,wood=L.castle?'#6f6a7a':'#8a5a34',edge=L.castle?'#4f4a5a':'#613d2b';
 ctx.save();ctx.globalAlpha=1-cageK;ctx.translate(0,-cageK*420);
 rect(x,top,w,L.ground-top,wood);rect(x,top,w,14,edge);rect(x,L.ground-14,w,14,edge);rect(x,top,14,L.ground-top,edge);rect(x+w-14,top,14,L.ground-top,edge);
 for(let i=1;i<6;i++)rect(x+i*w/6-3,L.top+2*L.C+14,6,L.ground-L.top-2*L.C-28,edge);
 tenFrames(true);
 const lx=x+w-48,ly=top-4;ctx.strokeStyle='#c9961a';ctx.lineWidth=6;ctx.beginPath();ctx.arc(lx,ly-10,12,Math.PI,0);ctx.stroke();rounded(lx-18,ly-10,36,28,6,'#f8bd40','#c9961a');rect(lx-3,ly,6,10,'#253a36');
 ctx.restore();
}
function drawFrames(){
 const W=VW,dx=drop?.i==='ledge'?drop.sx:0,dy=drop?.i==='ledge'?drop.y:0,stoneLook=L.castle;
 backdrop(W,L.ledgeTop+90);liquid();
 const g=L.cx-L.width/2-120,gw=Math.min(W-30,L.cx+L.width/2+120)-g;
 rect(g,L.ground,gw,VH-L.ground,stoneLook?'#8a8494':'#b99469');rect(g,L.ground,gw,9,stoneLook?'#b3adbd':'#78a75d');
 if(L.kind==='foe')drawFoe();else drawCage();
 const lx=L.ledgeX+dx,ly=L.ledgeTop+dy;
 rect(lx,ly,L.ledgeW,VH-L.ledgeTop,stoneLook?'#8a8494':'#b99469');rect(lx+L.ledgeW-6,ly,6,VH-L.ledgeTop,stoneLook?'#6f6a7a':'#a7835b');rect(lx,ly,L.ledgeW,9,stoneLook?'#b3adbd':'#78a75d');
 if(state==='ask'||state==='fall'||state==='run'&&seg?.type==='throw')for(const [bx,by] of [[170,-12],[192,-12],[181,-30]])starBall(lx+bx,ly+by,11);
 if(seg?.type==='throw')starBall(seg.ball.x,seg.ball.y,L.C*.34);
 drawHero(leo,HERO);
 if(state==='fall'&&leo.y>L.liquid-10)liquid();
 for(const c of confetti){ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.r);rect(-4,-2,8,4,c.c);ctx.restore()}
}
function draw(){
 ctx.setTransform(1,0,0,1,0,0);rect(0,0,VW,VH,'#cce9ec');
 if(scene==='map'){drawMap();return}
 ctx.setTransform(L.scale,0,0,L.scale,0,0);if(L.words)drawWords();else if(L.frames)drawFrames();else drawLevel();
}
let last=0;
function frame(t){const dt=last?Math.min((t-last)/1000,.1):0;last=t;tick(dt);draw();requestAnimationFrame(frame)}

$('sky-problem').addEventListener('submit',e=>{e.preventDefault();submit()});
$('hint').onclick=showHint;$('skip').onclick=skip;$('next').onclick=backToMap;$('again').onclick=startOver;$('play-level').onclick=playLevel;
$('open-settings').onclick=()=>me?openSettings():openPlayers();$('open-players').onclick=openPlayers;
$('add-player').onclick=()=>editPlayer('new');$('save-player').onclick=savePlayer;$('cancel-player').onclick=()=>{editing=null;renderPlayers()};$('remove-player').onclick=removePlayer;$('close-players').onclick=()=>$('players').close();
$('player-name').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();savePlayer()}});
// Someone has to be playing: Escape does not close the first "Who's playing?".
$('players').addEventListener('cancel',e=>{if(!me)e.preventDefault()});for(const m of NJ.modes)$('mode-'+m).onclick=()=>setMode(m);$('change').onclick=openSettings;$('open-report').onclick=openReport;$('reset-memory').onclick=resetMemory;
$('settings-form').addEventListener('submit',e=>{if(e.submitter?.value==='start')applySettings()});
$('settings-form').addEventListener('change',showSettingsParts);
for(const d of ['1','2','3','4','5','6','7','8','9','0','back']){const b=document.createElement('button');b.type='button';b.textContent=d==='back'?'⌫':d;b.setAttribute('aria-label',d==='back'?'Delete':d);b.onclick=()=>typeDigit(d);$('pad').append(b)}
// On the map a tap plays the next level; in a level, tapping a platform answers with its number.
canvas.addEventListener('pointerdown',e=>{
 if(scene==='map'){if(state==='map')playLevel();return}
 const box=canvas.getBoundingClientRect(),wx=(e.clientX-box.left)*VW/box.width/L.scale,wy=(e.clientY-box.top)*VH/box.height/L.scale;
 if(L.words){tapWords(wx,wy);return}
 if(state!=='ask'||prob.blank!=='answer')return;
 if(L.frames){for(let n=1;n<=L.cap;n++){const c=L.cell(n);if(Math.abs(wx-c.x)<=L.C/2&&Math.abs(wy-c.y)<=L.C/2){answerInput.value=String(n);answerInput.focus()}}return}
 const i=Math.round((wx-L.x(0))/L.S);
 if(i>=0&&i<=L.max&&Math.abs(wx-L.x(i))<=L.S/2&&wy>L.top-90){answerInput.value=String(i);answerInput.focus()}
});
// Digits typed anywhere go to the answer box; Enter plays the next level or skips an animation.
document.addEventListener('keydown',e=>{
 if($('settings').open||$('report').open||$('players').open)return;
 if(['run','fall','map-walk'].includes(state)&&(e.key==='Enter'||e.key===' ')){e.preventDefault();skip();return}
 if(state==='map'&&e.key==='Enter'&&document.activeElement!==$('play-level')){e.preventDefault();playLevel();return}
 if(state==='ask'&&L?.words&&scene==='level'){if(prob.type==='spell'&&/^[a-z]$/i.test(e.key)){e.preventDefault();typeLetter(e.key)}else if(prob.type==='grammar'&&/^[1-9]$/.test(e.key)){e.preventDefault();chooseTile(+e.key)}return}
 if(state==='ask'&&document.activeElement!==answerInput&&/^\d$/.test(e.key)){e.preventDefault();typeDigit(e.key)}
});
// Called at the end of words.js, once every script has loaded.
function startPage(){
 showMode();newRound();
 // Carry on as whoever played on this device last, or ask who is playing.
 {const last=(()=>{try{return localStorage.getItem(PLAYER_KEY)}catch{return null}})(),p=family.players[last];if(p&&!p.deleted&&p.name)usePlayer(p);else openPlayers()}
 saveNote();pullShared();
 // Coming back to the page picks up progress made on another device.
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')pullShared()});
 requestAnimationFrame(frame);
}
