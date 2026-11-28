'use strict';
// Problems and the practice memory for Super L.E.O. Math (number line and ten frames).
// No page code here, so tests can load it alone.
(function(root){
 // Spelling and grammar settings are checked by WordJump.settings (words-core.js) and kept here as `words`.
 const modes=['line','frames','spell','grammar'],ops=['add','sub','mix','missing'],maxes=[5,10,20],rounds=[5,10];
 function settings(s){s=s||{};const W=root.WordJump;return {mode:modes.includes(s.mode)?s.mode:'line',op:ops.includes(s.op)?s.op:'add',max:maxes.includes(+s.max)?+s.max:10,round:rounds.includes(+s.round)?+s.round:10,words:W?W.settings(s.words):s.words||{}}}
 // Every problem whose hops stay on the number line 0..max. Zero hops are left out.
 function choices(op,max){
  if(op==='mix')return choices('add',max).concat(choices('sub',max));
  const out=[];
  for(let a=0;a<=max;a++)for(let b=1;b<=max;b++){
   if(op==='add'&&a+b<=max)out.push({op:'add',a,b,start:a,end:a+b,hops:b,answer:a+b,blank:'answer'});
   if(op==='sub'&&a-b>=0)out.push({op:'sub',a,b,start:a,end:a-b,hops:b,answer:a-b,blank:'answer'});
   if(op==='missing'&&a+b<=max)out.push({op:'add',a,b,start:a,end:a+b,hops:b,answer:b,blank:'b'});
  }
  for(const p of out){p.max=max;p.symbol=p.op==='add'?'+':'−'}
  return out;
 }
 function key(p){return p.blank==='b'?`hops:${p.a}+?=${p.end}`:`${p.op}:${p.a}${p.op==='add'?'+':'-'}${p.b}`}
 function check(p,value){
  const t=String(value??'').trim();
  if(!/^\d{1,2}$/.test(t))return {ok:false,empty:true};
  const n=Number(t);return {ok:n===p.answer,value:n};
 }
 // The numbers Super L.E.O. lands on, one per hop.
 function path(p){const dir=p.op==='add'?1:-1;return Array.from({length:p.hops},(_,i)=>p.start+dir*(i+1))}
 function text(p,solved){return `${p.a} ${p.symbol} ${p.blank==='b'&&!solved?'?':p.b} = ${p.blank==='answer'&&!solved?'?':p.end}`}

 // What kind of slip a wrong answer probably was.
 function mistake(p,v){
  if(p.blank==='answer'&&v===(p.op==='add'?p.a-p.b:p.a+p.b))return 'wrong-way';
  if(p.blank==='b'&&v===p.end)return 'gave-landing';
  if(Math.abs(v-p.answer)===1)return 'off-by-one';
  return 'other';
 }
 const mistakeNames={'off-by-one':'Off by one (counted the platforms, not the hops)','wrong-way':'Hopped the wrong way (+ and − mixed up)','gave-landing':'Gave the landing number instead of the hops','other':'Other answers'};
 const frameMistakeNames={'off-by-one':'Off by one (miscounted by one)','wrong-way':'Put in instead of taking away, or the other way (+ and − mixed up)','gave-landing':'Gave the total instead of how many more','other':'Other answers'};
 function mistakeName(kind,mode){return (mode==='frames'?frameMistakeNames:mistakeNames)[kind]||kind}

 // Practice memory and a small learning model.
 // Each problem is described by a few features. An online logistic regression learns how much
 // each feature raises the chance of a first-try miss for this player. Each fact's own recent
 // record is then blended with that prediction (the prediction counts as two pretend tries),
 // so a fact he has never seen still gets a sensible estimate.
 const features=['start','take away','missing number (3 + ? = 7)','adding or taking away 5 or more','crossing 10','numbers past 10','zero in the problem'];
 function describe(p){const lo=Math.min(p.start,p.end),hi=Math.max(p.start,p.end);return [1,p.op==='sub'?1:0,p.blank==='b'?1:0,p.hops>=5?1:0,lo<10&&hi>10?1:0,hi>10?1:0,p.a===0||p.end===0?1:0]}
 const sigmoid=z=>1/(1+Math.exp(-z));
 function learner(s){
  s=s&&typeof s==='object'?s:{};
  const w=Array.isArray(s.w)&&s.w.length===features.length&&s.w.every(Number.isFinite)?s.w.slice():[-1.4,0,0,0,0,0,0];
  return {w,n:Number.isInteger(s.n)&&s.n>=0?s.n:0,facts:s.facts&&typeof s.facts==='object'&&!Array.isArray(s.facts)?s.facts:{},log:Array.isArray(s.log)?s.log.slice(-400):[]};
 }
 function predict(m,p){const x=describe(p);return sigmoid(m.w.reduce((t,w,i)=>t+w*x[i],0))}
 function chance(m,p){const f=m.facts[key(p)],prior=predict(m,p);return f?(f.ew+2*prior)/(f.es+2):prior}
 // result: {wrong:[values], hint:boolean, ms:number}. Only the first try teaches the model.
 function record(m,p,result){
  const wrong=result.wrong||[],y=wrong.length?1:result.hint?.5:0,x=describe(p),err=y-predict(m,p);
  m.w=m.w.map((w,i)=>w+.2*err*x[i]-(i?.002*w:0));
  const k=key(p),f=m.facts[k]||(m.facts[k]={text:text(p,true),seen:0,missed:0,es:0,ew:0,recent:'',mistakes:{},answers:[]});
  f.seen++;if(y===1)f.missed++;f.es=f.es*.8+1;f.ew=f.ew*.8+y;f.recent=(f.recent+(y===1?'x':y?'h':'o')).slice(-5);f.last=m.n;
  for(const v of wrong){const t=mistake(p,v);f.mistakes[t]=(f.mistakes[t]||0)+1;f.answers=f.answers.concat(v).slice(-6)}
  m.log=m.log.concat({k,y,wrong,ms:Math.round(result.ms||0),at:result.at||0}).slice(-400);m.n++;
 }
 function recentMisses(f){return f?[...f.recent.slice(-3)].filter(c=>c==='x').length:0}
 // Pick the next problem: trickier facts (by chance()) come up more often, recent ones rest.
 function pick(m,s,rng=Math.random,recent=[]){
  s=settings(s);const list=choices(s.op,s.max);
  const weights=list.map(p=>{const k=key(p);let w=.3+3*chance(m,p);if(recent.includes(k))w*=recent[recent.length-1]===k?0:.1;if(recentMisses(m.facts[k]))w*=1.5;return w});
  let r=rng()*weights.reduce((a,b)=>a+b,0);
  for(let i=0;i<list.length;i++){r-=weights[i];if(r<0&&weights[i]>0)return list[i]}
  return list.filter((p,i)=>weights[i]>0).pop()||list[0];
 }
 // The castle problem: the trickiest fact that has not just been played. Near-ties go to more hops,
 // so a new player's castle is a big jump rather than 0 + 1.
 function hardest(m,s,recent=[]){
  s=settings(s);let best=null,score=-1;
  for(const p of choices(s.op,s.max)){if(recent.includes(key(p)))continue;const c=chance(m,p)+.01*p.hops/s.max;if(c>score){best=p;score=c}}
  return best||pick(m,s,Math.random,[]);
 }
 // ----- Levels: a chain of problems that carries him from the start to the goal -----
 // Adding levels climb to the top number; taking-away levels go down to 0. With "both", a level
 // still heads for its goal but some steps go the other way for a little while.
 function stepsFor(max){return max<=5?2:max<=10?3:4}
 function levelPlan(s,down,rng=Math.random){
  s=settings(s);const third=Math.max(1,Math.floor(s.max/3)),off=Math.floor(rng()*third);
  return down?{start:s.max-off,goal:0,steps:stepsFor(s.max)}:{start:off,goal:s.max,steps:stepsFor(s.max)};
 }
 // The next problem from `pos` with `left` problems still to go (counting this one). The last one
 // lands exactly on the goal; earlier ones leave at least one hop for each problem after them.
 // Like pick(), trickier problems come up more often; on a castle level the trickiest one is chosen.
 function nextStep(m,s,pos,goal,left,o={}){
  s=settings(s);const rng=o.rng||Math.random,recent=o.recent||[],dir=Math.sign(goal-pos)||1;
  const all=choices(s.op,s.max).filter(p=>p.start===pos),way=p=>Math.sign(p.end-pos);
  const fits=p=>left<=1?p.end===goal:p.end!==goal&&(way(p)===dir?Math.abs(goal-p.end)>=left-1:o.back&&p.hops<=3);
  let list=all.filter(fits);
  if(!list.length)list=all.filter(p=>p.end===goal);
  if(!list.length)list=all.filter(p=>way(p)===dir);
  if(!list.length)return null;
  if(o.hard){let best=list[0],score=-1;for(const p of list){if(list.length>1&&recent.includes(key(p)))continue;const c=chance(m,p)+.01*p.hops/s.max;if(c>score){best=p;score=c}}return best}
  const weights=list.map(p=>{const k=key(p);let w=(.3+3*chance(m,p))*(way(p)===dir?1:.5);if(recent.includes(k))w*=recent[recent.length-1]===k?.02:.1;if(recentMisses(m.facts[k]))w*=1.5;return w});
  let r=rng()*weights.reduce((a,b)=>a+b,0);
  for(let i=0;i<list.length;i++){r-=weights[i];if(r<0)return list[i]}
  return list[list.length-1];
 }
 // How much help to give before he answers: 0 none, 1 a tip, 2 a tip and the hops after one miss.
 function support(m,p,mode){
  const f=m.facts[key(p)],c=chance(m,p),misses=recentMisses(f);
  const level=misses>=2?2:misses===1||c>=.5?1:0;
  const counts={};for(const fact of Object.values(m.facts))for(const [t,n] of Object.entries(fact.mistakes||{}))counts[t]=(counts[t]||0)+n;
  const own=f?Object.entries(f.mistakes).sort((a,b)=>b[1]-a[1])[0]?.[0]:null,usual=own||Object.entries(counts).filter(([t])=>t!=='other').sort((a,b)=>b[1]-a[1])[0]?.[0];
  return {level,chance:c,tip:level?(mode==='frames'?frameTip:tipFor)(p,usual):''};
 }
 function tipFor(p,kind){
  if(kind==='wrong-way'&&p.blank==='answer')return p.op==='add'?'Tricky one! + means hop forward, to bigger numbers.':'Tricky one! − means hop back, to smaller numbers.';
  if(kind==='gave-landing'&&p.blank==='b')return 'Tricky one! The answer is how many hops, not where he lands.';
  if(kind==='off-by-one')return `Tricky one! Count the jumps, not the platforms. Don't count ${p.start}.`;
  return `Tricky one! Put your finger on ${p.start} and count each hop.`;
 }
 function frameTip(p,kind){
  if(kind==='wrong-way'&&p.blank==='answer')return p.op==='add'?'Tricky one! + means put more in.':'Tricky one! − means take some away.';
  if(kind==='gave-landing'&&p.blank==='b')return `Tricky one! The answer is how many more, not ${p.end}.`;
  if(kind==='off-by-one')return 'Tricky one! Count each one as it lands.';
  return 'Tricky one! Look for a full row of 5, then count on.';
 }
 // A grown-up summary of what the memory and the model have found.
 function report(m,s){
  s=settings(s);const facts=Object.entries(m.facts).map(([k,f])=>({k,...f}));
  const tries=facts.reduce((t,f)=>t+f.seen,0),missed=facts.reduce((t,f)=>t+f.missed,0);
  const tricky=facts.filter(f=>f.missed>0).map(f=>({...f,score:(f.ew+.5)/(f.es+1)})).sort((a,b)=>b.score-a.score||b.missed-a.missed).slice(0,8)
   .map(f=>({text:f.text,missed:f.missed,seen:f.seen,recent:f.recent,answers:f.answers,usual:Object.entries(f.mistakes).sort((a,b)=>b[1]-a[1])[0]?.[0]||null}));
  const mistakes={};for(const f of facts)for(const [t,n] of Object.entries(f.mistakes||{}))mistakes[t]=(mistakes[t]||0)+n;
  const patterns=m.n>=12?features.slice(1).map((name,i)=>({name,weight:m.w[i+1]})).filter(f=>Math.abs(f.weight)>=.35).sort((a,b)=>b.weight-a.weight):[];
  const focus=choices(s.op,s.max).map(p=>({text:text(p,true),chance:chance(m,p),seen:!!m.facts[key(p)]})).sort((a,b)=>b.chance-a.chance).slice(0,5);
  return {tries,missed,firstTry:tries?Math.round(100*(tries-missed)/tries):null,tricky,mistakes,patterns,focus,learning:m.n<12};
 }
 // ----- Players -----
 // The family's save: {version:2, players:{id:{id,name,hero,settings,stars,learner,frames,changes,created}}}.
 // Each player counts their own changes, so when two children play at once on two devices, merging
 // keeps, player by player, whichever copy has more changes and nobody's progress is lost.
 // A removed player stays as {deleted:true} so the removal reaches every device.
 const heroes=[{id:'leo',name:'Super L.E.O.',they:'he',them:'him'},{id:'blyth',name:'Princess Blyth',they:'she',them:'her'}];
 const count=v=>Number.isInteger(v)&&v>=0?v:0;
 // Where a player is on the island map: the levels finished in the current course, for the settings in `key`.
 function course(c){
  if(!c||typeof c!=='object'||typeof c.key!=='string'||!Array.isArray(c.results))return null;
  return {key:c.key.slice(0,40),results:c.results.slice(0,10).filter(r=>r&&typeof r.text==='string').map(r=>({text:r.text.slice(0,80),first:!!r.first,wrong:Array.isArray(r.wrong)?r.wrong.filter(Number.isInteger).slice(0,20):[]}))};
 }
 function courseKey(s){s=settings(s);const w=s.words||{};return (s.mode==='spell'||s.mode==='grammar'?[s.mode,w.stage,w.source,(w.skills||[]).join('+'),s.round]:[s.mode,s.op,s.max,s.round]).join('|')}
 // One map position per game, so switching between the number line and ten frames keeps both.
 function courses(p){const out={},fits=(c,m)=>c&&c.key.startsWith(m+'|')?c:null;for(const m of modes){const c=fits(course(p.courses?.[m]),m)||fits(course(p.course),m);if(c)out[m]=c}return out}
 // A map position for a player who has none saved (their device ran a version that did not save it):
 // rebuild it from the answers in the practice memory. Each finished level is a chain of answers, each
 // starting where the last ended, that ends at 0 or the top number. Finished courses are left out.
 function rebuildCourse(memory,s){
  s=settings(s);const log=Array.isArray(memory?.log)?memory.log:[],done=[];let chain=[];
  for(const e of log){
   const m=/^(?:(add|sub):(\d+)([+-])(\d+)|hops:(\d+)\+\?=(\d+))$/.exec(e?.k||'');
   if(!m){chain=[];continue}
   const a=+(m[2]??m[5]),b=m[5]!=null?+m[6]-+m[5]:+m[4],sym=m[3]==='-'?'−':'+',end=m[5]!=null?+m[6]:m[3]==='-'?a-b:a+b;
   if(a>s.max||end>s.max){chain=[];continue}
   if(!chain.length||chain[chain.length-1].end!==a)chain=[];
   chain.push({a,b,sym,end,first:e.y===0,wrong:Array.isArray(e.wrong)?e.wrong:[]});
   if(chain.length>1&&(end===s.max||end===0)){done.push({text:`${chain[0].a} ${chain.map(c=>`${c.sym} ${c.b}`).join(' ')} = ${end}`,first:chain.every(c=>c.first),wrong:chain.flatMap(c=>c.wrong)});chain=[]}
  }
  return done.slice(done.length-done.length%s.round);
 }
 const stageOf=v=>Number.isInteger(v)&&v>=1&&v<=5?v:1;
 function player(p,id){
  p=p&&typeof p==='object'?p:{};
  if(p.deleted)return {id,deleted:true,changes:count(p.changes)};
  return {id,name:typeof p.name==='string'?p.name.trim().slice(0,20):'',hero:heroes.some(h=>h.id===p.hero)?p.hero:'leo',
   settings:p.settings&&typeof p.settings==='object'?p.settings:{},courses:courses(p),stars:count(p.stars),learner:p.learner,frames:p.frames,spell:p.spell,grammar:p.grammar,
   words:typeof p.words==='string'?p.words.slice(0,3000):'',stages:{spell:stageOf(p.stages?.spell),grammar:stageOf(p.stages?.grammar)},stageAt:{spell:count(p.stageAt?.spell),grammar:count(p.stageAt?.grammar)},changes:count(p.changes),created:count(p.created)};
 }
 function family(raw){
  raw=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};const players={};
  if(raw.players&&typeof raw.players==='object'){for(const [id,p] of Object.entries(raw.players))if(/^[A-Za-z0-9_-]{1,40}$/.test(id))players[id]=player(p,id)}
  // Version 1 kept one unnamed player's progress at the top. Every device turns it into the same player.
  else if(raw.settings||raw.learner||raw.frames||raw.stars)players.p1=player(raw,'p1');
  return {version:2,players};
 }
 function mergeFamilies(mine,theirs){const players={...theirs.players};for(const [id,p] of Object.entries(mine.players))if(!players[id]||p.changes>=players[id].changes)players[id]=p;return {version:2,players}}
 function sameFamily(a,b){const ids=new Set([...Object.keys(a.players),...Object.keys(b.players)]);return [...ids].every(id=>a.players[id]?.changes===b.players[id]?.changes&&!!a.players[id]?.deleted===!!b.players[id]?.deleted)}
 function roster(f){return Object.values(f.players).filter(p=>!p.deleted).sort((x,y)=>x.created-y.created||x.id.localeCompare(y.id))}
 function newId(rng=Math.random){return 'p'+Date.now().toString(36)+Math.floor(rng()*1e8).toString(36)}
 root.NumberJump={modes,ops,maxes,rounds,settings,choices,key,check,path,text,mistake,mistakeNames,mistakeName,features,describe,learner,predict,chance,record,pick,hardest,support,report,stepsFor,levelPlan,nextStep,heroes,course,courses,courseKey,rebuildCourse,player,family,mergeFamilies,sameFamily,roster,newId};
})(typeof window!=='undefined'?window:globalThis);
