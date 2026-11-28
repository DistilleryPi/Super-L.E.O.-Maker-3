'use strict';
// Spelling and grammar levels for Super L.E.O. Learning. Loaded after math.js and shares its page state
// (L, lvl, prob, leo, queue, state, tries, hint …) and helpers (rect, label, backdrop, liquid, burst …).
// A level is a chain of 2–3 words or sentences. Spelling: the letters sit on tiles along the platforms
// and the hero hops to each letter in turn. Grammar: the choices (or the sentence's own words) are on the
// platforms and the hero hops onto the right one. A wrong tile crumbles and the hero falls, as on the
// number line, and that tile is gone for the next try. The last word or sentence ends at the flagpole.
const WJ=window.WordJump;
const W={tiles:[],at:0,pos:0,peek:false,helper:false,spoken:''};

function isWords(mode=opts.mode){return mode==='spell'||mode==='grammar'}
// The word level in use: the grown-up's choice, or the one the game has settled on for this player.
function wordStage(){const s=opts.words.stage;return s==='auto'?(me?.stages?.[opts.mode]||1):s}

// Platforms in a row: a start platform (0), one per tile (1…n), then the flag. Grammar tiles are wider.
function makeTiles(labels,castle){
 const wide=labels.map(t=>Math.max(64,t.length*17+26)),gap=34,flagW=150;
 const total=90+wide.reduce((a,b)=>a+b+gap,0)+flagW+60,scale=Math.min(1,VW/total),viewW=VW/scale,viewH=VH/scale;
 const xs=[];let x=(viewW-total)/2+30+45;xs.push(x);x+=45+gap;
 for(const w of wide){xs.push(x+w/2);x+=w+gap}
 const flagLeft=x;
 return {words:true,castle,side:'right',scale,viewW,viewH,top:viewH-150,liquid:viewH-46,x:i=>xs[i],w:i=>i?wide[i-1]:90,n:labels.length,S:80,flagLeft,flagW,poleX:flagLeft+flagW-36};
}

function startWordLevel(){
 lvl={steps:wordStage()<=1?2:3,step:0,first:true,wrong:[],done:[],items:[]};
 scene='level';confetti=[];trail=[];doneArcs=[];queue=[];seg=null;flagRise=0;glow=null;drop=null;blink=0;
 nextWord();
}
// The next word or sentence: trickier ones come up more often, the castle asks the trickiest.
function nextWord(){
 const list=WJ.pool(opts.mode,opts.words,wordStage(),me?.words).filter(it=>!lvl.items.some(d=>d.key===it.key));
 prob=WJ.pick(model,list.length?list:WJ.pool(opts.mode,opts.words,wordStage(),me?.words),{recent,hard:isCastle()});
 recent=recent.concat(prob.key).slice(-6);lvl.items.push(prob);
 tries=0;wrongs=[];hint=false;W.peek=false;W.helper=false;W.pos=0;W.at=0;drop=null;glow=null;
 // Spelling: the word's letters plus a few likely slips, shuffled. Grammar: the choices (shuffled) or
 // the sentence's words in order; each tile remembers which choice it is.
 const shuffle=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
 W.tiles=prob.type==='spell'?shuffle([...prob.word,...WJ.decoys(prob.word,prob.word.length<=3?2:3)]).map(t=>({t,used:false,gone:false,choice:-1}))
  :(prob.skill==='sound'||prob.skill==='forms'?shuffle:a=>a)(prob.tiles.map((t,i)=>({t,used:false,gone:false,choice:i})));
 L=makeTiles(W.tiles.map(x=>x.t),isCastle());leo={x:L.x(0),y:L.top,face:1};
 support=WJ.tip(model,prob);state='ask';started=Date.now();
 renderWord();updateHud();
 say((isCastle()&&lvl.step===0?'🏰 Castle level! ':'')+(support.tip||wordPrompt()));
 speakWord();
}
function wordPrompt(){
 if(prob.type==='spell')return `Spell the word you hear. Hop on each letter in order.${prob.sentence?'':' Press 🔊 to hear it again.'}`;
 return prob.ask;
}
// What the voice says: the word, a sentence with it, the word again. Grammar reads the sentence.
function speakWord(){
 const text=prob.type==='spell'?(prob.sentence?`${prob.word}. ${prob.sentence.replace(/~/g,prob.word)} ${prob.word}.`:`${prob.word}.`):prob.sentence.replace(/___/g,'blank');
 W.spoken=text;const synth=window.speechSynthesis;if(!synth||typeof SpeechSynthesisUtterance==='undefined')return;
 try{synth.cancel();const u=new SpeechSynthesisUtterance(text);u.rate=.85;u.lang='en-CA';synth.speak(u)}catch{}
}
// The sky: 🔊, then the letter boxes (spelling) or the sentence with its gap (grammar).
function renderWord(done){
 const eq=$('equation');eq.textContent='';$('sky-problem').classList.add('words');
 const part=(t,c)=>{const s=document.createElement('span');s.textContent=t;if(c)s.className=c;eq.append(s);return s};
 const hear=document.createElement('button');hear.type='button';hear.className='hear';hear.textContent='🔊';hear.setAttribute('aria-label','Hear it again');hear.onclick=speakWord;eq.append(hear);
 if(prob.type==='spell'){
  if(W.peek&&!done)part(prob.word,'peek');
  else{const box=part('','slots');for(let i=0;i<prob.word.length;i++){const s=document.createElement('span');s.className='slot'+(i<W.pos?' filled':'');s.textContent=i<W.pos?prob.word[i]:'';box.append(s)}}
  return;
 }
 part(done?prob.fixed:prob.sentence,'sentence');
}

// A tile was chosen by tapping it, typing its letter, or typing its number (grammar).
function chooseTile(i){
 if(state!=='ask'||!W.tiles[i-1]||W.tiles[i-1].used||W.tiles[i-1].gone)return;sound?.unlock?.();
 const t=W.tiles[i-1],right=prob.type==='spell'?t.t===prob.word[W.pos]:prob.answer.includes(t.choice);
 const from=W.at;W.at=i;
 queue.push({type:'hop',obj:leo,to:{x:L.x(i),y:L.top},dur:.45+Math.abs(i-from)*.04,h:70+Math.abs(i-from)*12});
 if(right){
  state='run';t.used=true;
  queue.push({type:'wait',dur:.25,start:()=>{sound?.effect?.('pickup');glow=i;if(prob.type==='spell'){W.pos++;renderWord()}}});
  if(prob.type==='spell'&&W.pos+1<prob.word.length){queue.push({type:'wait',dur:0,start:()=>{state='ask';glow=null;updateHud()}});updateHud();return}
  wordDone();updateHud();return;
 }
 // Wrong: the tile crumbles under the hero.
 tries++;wrongs.push(prob.type==='spell'?{pos:W.pos,got:t.t}:t.choice);state='fall';hint=false;
 queue.push({type:'shake',dur:.5,start:()=>{drop={i,y:0,sx:0};sound?.effect?.('bump')}});
 planSplash(wordMessage(t));
 W.back=from;updateHud();say('Let’s see…');
}
function typeLetter(ch){
 if(state!=='ask'||prob.type!=='spell')return;ch=ch.toLowerCase();
 const want=prob.word[W.pos],free=W.tiles.map((t,i)=>({t,i})).filter(x=>!x.t.used&&!x.t.gone&&x.t.t===ch);
 if(!free.length){say(`There’s no ${ch.toUpperCase()} on the platforms. Try another letter.`);return}
 chooseTile((free.find(x=>x.t.t===want)||free[0]).i+1);
}
function wordMessage(t){
 const help=tries>=2||(support.level===2&&tries>=1);
 if(help)W.helper=true;
 if(prob.type==='spell'){
  const kind=WJ.mistake(prob,{pos:W.pos,got:t.t});
  const msg=kind==='double'?'Oops! Listen again: is there a double letter?':kind==='silent-e'?'Almost! Is there a quiet letter at the end?':kind==='vowel'?`Not ${t.t.toUpperCase()}. Say it slowly and listen for the middle sound.`:kind==='flip'?`Careful: ${t.t} and ${prob.word[W.pos]} look alike!`:`Not ${t.t.toUpperCase()}. What sound comes next?`;
  return msg+(help?' The glowing tile is next.':'');
 }
 return (prob.skill==='parts'?`“${t.t}” is not ${'aeiou'.includes(WJ.PART_NAMES[prob.sub][0])?'an':'a'} ${WJ.PART_NAMES[prob.sub]}. `:'Not that one. ')+WJ.hintFor(prob);
}
// A word spelled or a sentence fixed: remember it, then the next one, or the flagpole after the last.
function wordDone(){
 const first=tries===0&&!hint;
 WJ.record(model,prob,{wrong:wrongs,hint,ms:Date.now()-started,at:Date.now()});
 if(!first)lvl.first=false;lvl.wrong.push(...wrongs.map(w=>typeof w==='object'?w.got:prob.tiles[w]));lvl.done.push(prob);lvl.step++;
 if(first&&me)me.stars++;writeSaved();
 queue.push({type:'wait',dur:.9,start:()=>{renderWord(true);sound?.effect?.('win');say(`${first?'Yes!':'You got it!'} ${prob.type==='spell'?prob.word:prob.fixed}`);burst(leo.x,L.top-60,24,null)}});
 if(lvl.step>=lvl.steps){queue.push({type:'wait',dur:.4});planFinish()}
 else queue.push({type:'wait',dur:.2,start:nextWord});
}
function wordLevelText(){return lvl.done.map(it=>it.type==='spell'?it.word:it.fixed).join(' · ')}
// "Let the game choose" moves a level up or down after a finished level. Nothing is shown.
function adjustStage(){
 if(opts.words.stage!=='auto'||!me)return;
 const mode=opts.mode,now=me.stages[mode],next=WJ.nextStage(model,now,me.stageAt[mode]);
 if(next!==now){me.stages[mode]=next;me.stageAt[mode]=model.log.length;writeSaved()}
}
// After a fall: the crumbled tile is gone; back where the hero last stood.
function wordRespawn(message){
 if(W.tiles[drop?.i-1])W.tiles[drop.i-1].gone=true;
 drop=null;blink=1;W.at=W.back||0;leo={x:L.x(W.at),y:L.top,face:1};
 if(tries>=2||(support.level===2&&tries>=1))W.helper=true;
 state='ask';updateHud();shake();say(message);renderWord();
}
function peekWord(){
 if(state!=='ask')return;hint=true;
 if(prob.type==='spell'){W.peek=true;renderWord();say('Take a peek! It will hide again soon.');setTimeout(()=>{W.peek=false;if(prob.type==='spell')renderWord()},2500)}
 else{W.helper=true;say(WJ.hintFor(prob))}
 updateHud();
}
function tapWords(wx,wy){for(let i=1;i<=L.n;i++)if(Math.abs(wx-L.x(i))<=L.w(i)/2&&wy>L.top-110&&wy<L.top+80){chooseTile(i);return}}
// The tile the hero should hop to next (shown glowing after two misses or a hint).
function helperTile(){
 if(!W.helper||state!=='ask')return -1;
 const i=W.tiles.findIndex(t=>!t.used&&!t.gone&&(prob.type==='spell'?t.t===prob.word[W.pos]:prob.answer.includes(t.choice)));return i+1;
}

// ----- Drawing -----
function wordPillar(i){
 const w=i?Math.max(46,L.w(i)-10):70,dx=drop?.i===i?drop.sx:0,x=L.x(i)-w/2+dx,y=L.top+(drop?.i===i?drop.y:0),h=L.viewH-L.top,t=W.tiles[i-1];
 if(t?.gone)return;
 if(L.castle){rect(x,y,w,h,'#8a8494');rect(x+w-6,y,6,h,'#6f6a7a');rect(x,y,w,9,'#b3adbd')}
 else{rect(x,y,w,h,'#b99469');rect(x+w-6,y,6,h,'#a7835b');rect(x,y,w,9,'#78a75d')}
 if(!i||!t)return;
 let bg='#fff7e5',bd='#ba8550';
 if(t.used){bg='#effae6';bd='#78a75d'}
 if(helperTile()===i&&Math.sin(clock*8)>0){bg='#e4efff';bd='#326fc3'}
 if(drop?.i===i){bg='#ffd2cc';bd='#d16862'}
 if(glow===i){bg='#ffe36e';bd='#c9961a'}
 const tw=Math.max(40,w-8);rounded(L.x(i)-tw/2+dx,y+16,tw,44,10,bg,bd);
 label(prob.type==='spell'?t.t:t.t,L.x(i)+dx,y+39,prob.type==='spell'?30:24,t.used?'#78a75d':'#253a36');
}
function drawWords(){
 backdrop(L.viewW,L.top);liquid();
 for(let i=0;i<=L.n;i++)if(drop?.i!==i)wordPillar(i);
 flagPlatform();
 if(drop)wordPillar(drop.i);
 drawHero(leo,HERO);
 if(state==='fall'&&leo.y>L.liquid-10)liquid();
 for(const c of confetti){ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.r);rect(-4,-2,8,4,c.c);ctx.restore()}
}

startPage();
