
# Super L.E.O. Learning (number line, ten frames, spelling, grammar): runs dist/math-core.js and dist/math.js in JavaScriptCore with a small DOM stub.
import ctypes,pathlib
j=ctypes.CDLL('libjavascriptcoregtk-4.1.so.0')
j.JSGlobalContextCreate.restype=ctypes.c_void_p
j.JSGlobalContextCreate.argtypes=[ctypes.c_void_p]
j.JSStringCreateWithUTF8CString.restype=ctypes.c_void_p
j.JSStringCreateWithUTF8CString.argtypes=[ctypes.c_char_p]
j.JSEvaluateScript.restype=ctypes.c_void_p
j.JSEvaluateScript.argtypes=[ctypes.c_void_p,ctypes.c_void_p,ctypes.c_void_p,ctypes.c_void_p,ctypes.c_int,ctypes.POINTER(ctypes.c_void_p)]
j.JSValueToStringCopy.restype=ctypes.c_void_p
j.JSValueToStringCopy.argtypes=[ctypes.c_void_p,ctypes.c_void_p,ctypes.c_void_p]
j.JSStringGetUTF8CString.argtypes=[ctypes.c_void_p,ctypes.c_char_p,ctypes.c_size_t]
c=j.JSGlobalContextCreate(None)
dist=pathlib.Path(__file__).resolve().parents[1]/'dist'
stub='''const noop=()=>{};const elements={};const context=new Proxy({},{get:()=>noop,set:()=>true});
function element(){const listeners={};const el={value:'',hidden:false,disabled:false,textContent:'',dataset:{},children:[],listeners,
 classList:{add:noop,remove:noop,toggle:noop},style:{},append:c=>el.children.push(c),focus:()=>{document.activeElement=el},setAttribute:noop,
 addEventListener:(t,f)=>{listeners[t]=f},getContext:()=>context,getBoundingClientRect:()=>({left:0,top:0,width:1200,height:560}),showModal:()=>{el.open=true},close:()=>{el.open=false},open:false};
 Object.defineProperty(el,'textContent',{get:()=>el._text||'',set:v=>{el._text=String(v);if(v==='')el.children=[]}});return el}
const docListeners={};
const document={addEventListener:(t,f)=>{docListeners[t]=f},getElementById:id=>elements[id]||(elements[id]=element()),createElement:element,querySelector:()=>null,querySelectorAll:()=>[],activeElement:null};
const soundCalls=[];const window={addEventListener:noop,GameSound:{unlock:noop,effect:e=>soundCalls.push(e)}};
const spoken=[];window.speechSynthesis={cancel:noop,speak:u=>spoken.push(u.text)};function SpeechSynthesisUtterance(t){this.text=t}
const store={};const localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)}};
const requestAnimationFrame=noop,clearTimeout=noop;let timers=0;const setTimeout=()=>++timers;
// No Home Assistant until a test plugs one in.
let fetchImpl=null;function fetch(url,o){return fetchImpl?fetchImpl(url,o):Promise.reject(Error('offline'))}
function assert(v,s){if(!v)throw Error(s)}
'''
tests='''
// Every problem stays on the number line, has at least one hop, and its hops land on the end.
for(const op of NJ.ops)for(const max of NJ.maxes){
 const list=NJ.choices(op,max);assert(list.length>0,'problems exist for '+op+' '+max);
 assert(new Set(list.map(NJ.key)).size===list.length,'keys are unique '+op+' '+max);
 for(const p of list){
  assert(p.start>=0&&p.start<=max&&p.end>=0&&p.end<=max&&p.hops>=1,'on the line '+JSON.stringify(p));
  const path=NJ.path(p);assert(path.length===p.hops&&path[path.length-1]===p.end,'path ends on the end '+JSON.stringify(p));
  assert(p.op==='add'?p.a+p.b===p.end:p.a-p.b===p.end,'arithmetic '+JSON.stringify(p));
  assert(p.answer===(p.blank==='b'?p.b:p.end),'answer '+JSON.stringify(p));
 }
}
assert(NJ.choices('add',5).length===15&&NJ.choices('sub',10).length===55&&NJ.choices('mix',10).length===110,'problem counts');
const find=(op,a,b,blank='answer')=>NJ.choices(op,20).find(p=>p.a===a&&p.b===b&&p.blank===blank);
const p34=find('add',3,4),p73=find('sub',7,3),m25=find('missing',2,5,'b');
assert(NJ.check(p34,' 7 ').ok&&NJ.check(p34,'07').ok&&!NJ.check(p34,'8').ok,'check answers');
assert(NJ.check(p34,'').empty&&NJ.check(p34,'x').empty&&NJ.check(p34,'123').empty,'blank or bad input');
assert(NJ.text(p34)==='3 + 4 = ?'&&NJ.text(p34,true)==='3 + 4 = 7'&&NJ.text(m25)==='2 + ? = 7','equation text');
const bad=NJ.settings({mode:'abacus',op:'times',max:'99',round:3});assert(bad.mode==='line'&&bad.op==='add'&&bad.max===10&&bad.round===10,'settings fall back');
assert(NJ.settings({mode:'frames'}).mode==='frames','ten frames setting');
// Mistake kinds.
assert(NJ.mistake(p34,6)==='off-by-one'&&NJ.mistake(p34,8)==='off-by-one'&&NJ.mistake(p73,10)==='wrong-way'&&NJ.mistake(m25,7)==='gave-landing'&&NJ.mistake(p34,2)==='other','mistake kinds');
// The learning model: a fresh one predicts a low miss chance; misses on one fact raise it above unseen facts.
let m=NJ.learner(null);const fresh=NJ.chance(m,p34);assert(fresh>.1&&fresh<.3,'fresh prediction '+fresh);
for(let i=0;i<3;i++)NJ.record(m,p73,{wrong:[10]});
assert(NJ.chance(m,p73)>.5&&NJ.chance(m,p73)>NJ.chance(m,p34),'missed fact looks tricky');
assert(m.facts[NJ.key(p73)].missed===3&&m.facts[NJ.key(p73)].answers.join()==='10,10,10'&&m.facts[NJ.key(p73)].mistakes['wrong-way']===3,'wrong answers remembered');
let sup=NJ.support(m,p73);assert(sup.level===2&&/hop back/.test(sup.tip),'repeated misses get the most help with a tailored tip');
assert(NJ.support(NJ.learner(null),p34).level===0,'no help for a new fact');
assert(/take some away/.test(NJ.support(m,p73,'frames').tip)&&/total/.test(NJ.mistakeName('gave-landing','frames'))&&/platforms/.test(NJ.mistakeName('off-by-one','line')),'ten frame tips and mistake names');
// Picking: the missed fact comes up far more often than an average one; the last problem never repeats.
let seq=1;const rng=()=>(seq=(seq*16807)%2147483647)/2147483647;let hits=0;
for(let i=0;i<3000;i++){const q=NJ.pick(m,{op:'mix',max:10},rng,['add:1+1']);if(NJ.key(q)===NJ.key(p73))hits++;assert(NJ.key(q)!=='add:1+1','last problem rests')}
assert(hits/3000>3/110,'missed fact picked more often ('+hits+')');
assert(NJ.key(NJ.hardest(m,{op:'sub',max:10}))===NJ.key(p73),'castle picks the trickiest fact');
assert(NJ.key(NJ.hardest(m,{op:'sub',max:10},[NJ.key(p73)]))!==NJ.key(p73),'castle skips a fact just played');
// It generalises: many take-away misses and adding successes make unseen take-away problems look harder.
let g=NJ.learner(null);for(let i=0;i<40;i++){const q=NJ.choices('mix',10)[(i*37)%110];NJ.record(g,q,{wrong:q.op==='sub'?[q.answer+1]:[]})}
const unseenSub=find('sub',9,2),unseenAdd=find('add',1,2);assert(!g.facts[NJ.key(unseenSub)],'unseen fact');
assert(NJ.predict(g,unseenSub)>.5&&NJ.predict(g,unseenAdd)<.3&&NJ.predict(g,unseenSub)-NJ.predict(g,unseenAdd)>.25,'model learned that taking away is harder: '+NJ.predict(g,unseenSub)+' '+NJ.predict(g,unseenAdd));
const rep=NJ.report(g,{op:'mix',max:10});assert(rep.tries===40&&rep.patterns[0].name==='take away'&&rep.patterns[0].weight>0&&rep.tricky.length>0&&rep.mistakes['off-by-one']>0,'report shows the pattern');
// Saved memory survives JSON, and broken saves fall back to a fresh model.
const back=NJ.learner(JSON.parse(JSON.stringify(g)));assert(back.n===40&&Math.abs(NJ.predict(back,unseenSub)-NJ.predict(g,unseenSub))<1e-12,'memory round-trips');
const junk=NJ.learner({w:[1,'x'],facts:[],log:'no',n:-3});assert(junk.n===0&&junk.w.length===NJ.features.length&&!Array.isArray(junk.facts),'junk save is ignored');
// Levels are chains: every chain lands on its goal, one problem per step, each starting where the last ended.
for(const op of NJ.ops)for(const max of NJ.maxes)for(let t=0;t<40;t++){
 const down=op==='sub'||op==='mix'&&t%2===1,lv=NJ.levelPlan({op,max},down,rng),mm=NJ.learner(null);let pos=lv.start;
 assert(lv.steps===NJ.stepsFor(max)&&(down?lv.goal===0&&lv.start>max/2:lv.goal===max&&lv.start<max/2),'level plan '+op+max);
 for(let i=0;i<lv.steps;i++){const q=NJ.nextStep(mm,{op,max},pos,lv.goal,lv.steps-i,{rng,back:op==='mix'});assert(q&&q.start===pos,'step from '+pos+' '+op+max);pos=q.end}
 assert(pos===lv.goal,'chain reaches the goal '+op+max);
}
let backs=0;for(let t=0;t<300;t++){const q=NJ.nextStep(NJ.learner(null),{op:'mix',max:10},5,10,3,{rng,back:true});if(q.end<5)backs++;assert(q.end!==10,'not the goal with steps to go')}
assert(backs>10&&backs<150,'"both" sometimes hops back: '+backs);
for(let t=0;t<300;t++)assert(NJ.nextStep(NJ.learner(null),{op:'mix',max:10},5,10,3,{rng}).end>5,'no hops back unless asked');
assert(NJ.key(NJ.nextStep(m,{op:'sub',max:10},7,0,3,{hard:true}))===NJ.key(p73),'castle steps pick the trickiest fitting problem');
hits=0;for(let i=0;i<1000;i++)if(NJ.key(NJ.nextStep(m,{op:'sub',max:10},7,0,3,{rng}))===NJ.key(p73))hits++;assert(hits>250,'missed fact comes up more often within a level: '+hits);
// Players: version 1 saves become one unnamed player; merging keeps each player's newest copy.
const v1=NJ.family({settings:{op:'sub'},stars:5,learner:{n:3},changes:7});
assert(Object.keys(v1.players).join()==='p1'&&v1.players.p1.name===''&&v1.players.p1.stars===5&&v1.players.p1.changes===7&&v1.players.p1.hero==='leo','version 1 save becomes player p1');
assert(Object.keys(NJ.family(null).players).length===0&&Object.keys(NJ.family({players:{'bad id!':{name:'x'},ok:{name:' Ann ',hero:'dragon'}}}).players).join()==='ok'&&NJ.family({players:{ok:{name:' Ann ',hero:'dragon'}}}).players.ok.name==='Ann','junk players are cleaned up');
const mine={version:2,players:{sam:NJ.player({name:'Sam',stars:3,changes:5},'sam'),mia:NJ.player({name:'Mia',changes:2},'mia')}};
const theirs={version:2,players:{sam:NJ.player({name:'Sam',stars:9,changes:8},'sam'),mia:NJ.player({name:'Mia',changes:2},'mia'),zed:NJ.player({name:'Zed',changes:1},'zed')}};
const both=NJ.mergeFamilies(mine,theirs);
assert(both.players.sam.stars===9&&both.players.mia===mine.players.mia&&both.players.zed.name==='Zed',"merge keeps each player's newest copy (ties keep this device's)");
assert(!NJ.sameFamily(both,mine)&&NJ.sameFamily(both,theirs),'same family compares changes');
const gone=NJ.mergeFamilies({version:2,players:{mia:{id:'mia',deleted:true,changes:3}}},theirs);assert(gone.players.mia.deleted&&NJ.roster(gone).map(p=>p.name).join()==='Sam,Zed','a removal reaches other devices');
assert(NJ.heroes.map(h=>h.id).join()==='leo,blyth'&&NJ.newId()!==NJ.newId(),'heroes and ids');
const kept=NJ.course({key:'line|add|10|10',results:[{text:'1 + 9 = 10',first:1,wrong:[3,'x']},{nope:1}]});
const both2=NJ.player({courses:{line:{key:'line|add|10|10',results:[]},frames:{key:'line|add|10|10',results:[]}},course:{key:'frames|sub|10|5',results:[]}},'c').courses;
assert(both2.line&&both2.frames.key==='frames|sub|10|5'&&Object.keys(NJ.player({courses:'junk'},'b').courses).length===0,'one course per game; a course under the wrong game is dropped');
// A missing map position is rebuilt from the answers: finished chains only, finished courses left out.
const logOf=keys=>({log:keys.map(k=>({k,y:0}))});
const rebuilt=NJ.rebuildCourse(logOf(['hops:5+?=16','hops:16+?=18','hops:18+?=19','hops:19+?=20','hops:1+?=16','hops:16+?=20','hops:2+?=5']),{op:'missing',max:20,round:10});
assert(rebuilt.length===2&&rebuilt[0].text==='5 + 11 + 2 + 1 + 1 = 20'&&rebuilt[1].text==='1 + 15 + 4 = 20'&&rebuilt[0].first,'rebuilt from the answers, the unfinished level left out');
const downR=NJ.rebuildCourse(logOf(['sub:9-3','sub:6-4','sub:2-2','add:1+2','add:3+2']),{op:'mix',max:10,round:5});assert(downR.length===1&&downR[0].text==='9 − 3 − 4 − 2 = 0','taking-away levels count too');
const many=NJ.rebuildCourse(logOf(Array(7).fill(['add:0+5','add:5+5']).flat()),{op:'add',max:10,round:5});assert(many.length===2,'a finished course is left out: '+many.length);
assert(NJ.rebuildCourse(logOf(['add:0+5','add:5+5']),{op:'add',max:20,round:10}).length===0&&NJ.rebuildCourse(null,{}).length===0,'other number ranges and empty memories give nothing');
assert(kept.results.length===1&&kept.results[0].first===true&&kept.results[0].wrong.join()==='3'&&NJ.courseKey({mode:'frames',op:'sub',max:20,round:5})==='frames|sub|20|5','saved courses are cleaned up');
'core ok';
'''
page='''
// First visit: nobody has played on this device, so it asks for a name and a character.
assert(elements.players.open&&!elements['player-edit'].hidden&&elements['cancel-player'].hidden&&!me,'first visit asks who is playing');
let esc=false;elements.players.listeners.cancel({preventDefault:()=>{esc=true}});assert(esc,'Escape cannot skip choosing a player');
elements['player-name'].value='  ';savePlayer();assert(elements['player-note'].textContent==='Type a name first.'&&!me,'a name is needed');
elements['player-name'].value=' Sam ';savePlayer();
assert(me&&me.name==='Sam'&&me.hero==='leo'&&!elements.players.open&&elements.settings.open,'new player, then choose numbers');
assert(elements['player-chip'].textContent==='👤 Sam'&&store.superLeoMathPlayer===me.id&&JSON.parse(store.superLeoNumberJump).players[me.id].name==='Sam','name in the header, saved, and remembered on this device');
const samId=me.id;elements.settings.open=false;
assert(scene==='map'&&state==='map-walk'&&!elements['skip'].hidden,'course starts with a walk on the map');
skip();assert(state==='map'&&hero.x===MAPS[10][1][0]&&elements['play-level'].textContent==='▶ Play level 1','walks to level 1');
for(const max of NJ.maxes)for(const side of ['right','left']){const l=makeLayout(max,false,side);assert(l.scale<=1&&Math.min(l.x(0)-l.P/2,l.flagLeft)>=0&&Math.max(l.poleX+60,l.x(max)+l.P/2,l.flagLeft+l.flagW)<=l.viewW,'fits '+max+' '+side);assert(l.S-l.P>=20,'gaps visible '+max)}
for(const k of [5,10])for(const [x,y] of MAPS[k])assert(x>40&&x<1160&&y>200&&y<520,'map spot on screen');
canvas.listeners.pointerdown({clientX:10,clientY:10});
assert(scene==='level'&&state==='ask'&&!L.castle&&elements['map-panel'].hidden&&!elements['sky-problem'].hidden,'tapping the map plays the level');
assert(lvl.steps===3&&lvl.goal===10&&lvl.start<=2&&prob.start===lvl.start&&L.side==='right'&&elements['round-label'].textContent==='LEVEL 1 OF 10 · STEP 1 OF 3','a level is a chain of three problems from near 0 up to 10');
draw();
// Put a known problem first in a level: start at p.start, `steps` problems to reach `goal`.
function force(p,goal=10,steps=3){lvl={start:p.start,goal,steps,pos:p.start,step:0,first:true,wrong:[],done:[]};L=makeLayout(10,L.castle,goal?'right':'left');prob=p;support=NJ.support(model,p);leo={x:L.x(p.start),y:L.top,face:1};renderEquation();state='ask';tries=0;wrongs=[];hint=false;trail=[];doneArcs=[];queue=[];seg=null;glow=null;drop=null;flagRise=0}
force(p34);
assert(elements.equation.children.length===5&&elements.equation.children[4]===answerInput,'answer box after =');
answerInput.value='';submit();assert(state==='ask'&&tries===0,'empty answer is not a try');
// A wrong answer hops to that number, the platform crumbles and the hero falls, then is back where the problem started.
answerInput.value='8';submit();assert(state==='fall'&&tries===1,'wrong answer falls');
for(let i=0;i<5*9;i++)tick(.05);
assert(trail.length===5&&trail.every(a=>a.bad)&&Math.abs(leo.x-L.x(8))<1,'hops five to the chosen 8');
for(let i=0;i<8;i++)tick(.05);assert(drop&&drop.i===8,'platform 8 crumbles');draw();
for(let i=0;i<16;i++)tick(.05);assert(leo.y>L.liquid&&drop.y>0,'falls into the water');draw();
skip();assert(state==='ask'&&!drop&&trail.length===0&&leo.x===L.x(3)&&blink>0&&!hint,'back at the start of this problem');
assert(elements.feedback.textContent.startsWith('So close'),'explains the fall: '+elements.feedback.textContent);
assert(soundCalls.includes('hurt')&&soundCalls.includes('bump'),'fall sounds');
answerInput.value='2';submit();skip();assert(tries===2&&hint&&elements.feedback.textContent==='That was 1 hop. We need 4! Follow the dashed arcs and count.','second miss shows the hops');
draw();
// Right: he hops to 7 and stays there; the next problem starts from 7.
const starsBefore=me.stars,nBefore=model.n;answerInput.value='7';submit();
assert(state==='run'&&me.stars===starsBefore&&lvl.wrong.join()==='8,2'&&!lvl.first,'misses mean no star');
assert(model.n===nBefore+1&&model.facts[NJ.key(p34)].answers.join()==='8,2','wrong answers remembered for the model');
assert(JSON.parse(store.superLeoNumberJump).players[samId].learner.n===model.n,'practice memory saved for Sam');
for(let i=0;i<4*10+2;i++)tick(.05);assert(trail.length===4&&glow===7&&Math.abs(leo.x-L.x(7))<1,'four counted hops land on 7');
skip();assert(state==='ask'&&prob.start===7&&lvl.step===1&&doneArcs.length===4&&flagRise===0&&leo.x===L.x(7)&&(prob.end===8||prob.end===9),'no run to the flag: the next problem starts at 7 and leaves a hop for the last one');
assert(elements['round-label'].textContent.endsWith('STEP 2 OF 3')&&(support.tip||elements.feedback.textContent.startsWith("You're on 7.")),'step 2 of 3: '+elements.feedback.textContent);draw();
answerInput.value=String(prob.answer);submit();skip();assert(state==='ask'&&lvl.step===2&&prob.end===10&&me.stars===starsBefore+1,'step 3 lands on 10; a first try earns a star');
answerInput.value=String(prob.answer);submit();skip();
assert(state==='solved'&&!elements.solved.hidden&&flagRise===1&&Math.abs(leo.x-(L.poleX-23))<1&&elements.next.textContent==='Back to the map →','the last answer lands on 10 and he climbs the flagpole');
assert(results[0].text===`3 + 4 + ${lvl.done[1].b} + ${lvl.done[2].b} = 10`&&!results[0].first&&elements['solved-title'].textContent===results[0].text,'the level as one sum: '+results[0].text);
// Back on the map he walks to the next level.
backToMap();assert(scene==='map'&&state==='map-walk'&&hero.x===MAPS[10][1][0],'back on level 1 spot');skip();assert(state==='map'&&hero.x===MAPS[10][2][0]&&hero.y===MAPS[10][2][1],'walked to level 2');draw();
// The map position is saved: reloading the page picks up the course at level 2.
const savedSam=JSON.parse(store.superLeoNumberJump).players[samId];assert(savedSam.courses.line.key==='line|add|10|10'&&savedSam.courses.line.results.length===1&&savedSam.courses.line.results[0].text===results[0].text&&!savedSam.courses.frames,'map position saved after a level');
family=readFamily();usePlayer(family.players[samId]);assert(me===family.players[samId]&&results.length===1&&!results[0].first&&state==='map-walk'&&hero.x===MAPS[10][1][0],'a reload resumes the course');
// A device that never saved a map position: rebuilt from the answers on reload.
{const saved=family.players[samId].courses;family.players[samId].courses={};usePlayer(family.players[samId]);assert(results.length===1&&results[0].text===savedSam.courses.line.results[0].text,'no saved position: rebuilt from the answers');family.players[samId].courses=saved;usePlayer(family.players[samId])}
skip();assert(hero.x===MAPS[10][2][0]&&elements['play-level'].textContent==='▶ Play level 2'&&elements.progress.textContent.startsWith('✓ ●'),'and walks on to level 2');
// A course saved for other settings, or already finished, starts fresh.
assert(savedCourse({...me,courses:{line:{...me.courses.line,key:'line|sub|10|10'}}}).length===0&&savedCourse({...me,courses:{line:{...me.courses.line,results:Array(10).fill(results[0])}}}).length===0,'other settings or a finished course start fresh');
// A number past the line ends with a leap into the gap; a wrong-way answer gets its own message.
playLevel();force(p34);answerInput.value='15';submit();skip();assert(state==='ask'&&elements.feedback.textContent==="15 isn't on this number line!",'off the line');
force(p73,0);answerInput.value='10';submit();for(let i=0;i<20;i++)tick(.05);assert(leo.face===1,'hops forward for the wrong way');skip();assert(elements.feedback.textContent.startsWith('Oops, wrong way! − means hop back.'),'wrong way message');
force(m25);assert(elements.equation.children[2]===answerInput,'answer box replaces the missing number');
answerInput.value='7';submit();skip();assert(elements.feedback.textContent.startsWith('7 is where the hops land'),'gave the landing number');
answerInput.value='5';submit();skip();assert(state==='ask'&&prob.start===7,'missing number solved, on to the next step');
// Taking away: start near the top, hop down to 0, and the flag is before 0.
results.push({text:'x',first:true,wrong:[]});opts=NJ.settings({...opts,op:'sub'});state='map';playLevel();
assert(L.side==='left'&&lvl.goal===0&&lvl.start>=8&&L.flagLeft+L.flagW<L.x(0),'taking-away level heads for 0 with the flag before it');draw();
for(let i=0;i<5&&state!=='solved';i++){answerInput.value=String(prob.answer);submit();skip()}
assert(state==='solved'&&lvl.pos===0&&flagRise===1&&Math.abs(leo.x-(L.poleX+23))<1&&leo.face===-1&&/−/.test(results[results.length-1].text),'hopped down to 0 and up the flagpole on the left');draw();
opts=NJ.settings({...opts,op:'add'});
// Play through to the castle: it has lava and asks the trickiest problems.
let guard=0;while(results.length<opts.round-1&&guard++<50){backToMap();skip();playLevel();for(let i=0;i<5&&state!=='solved';i++){answerInput.value=String(prob.answer);submit();skip()}}
backToMap();skip();assert(elements['play-level'].textContent==='🏰 Enter the castle','castle is last');
playLevel();assert(L.castle&&elements.feedback.textContent.startsWith('🏰')||L.castle,'castle level');
draw();answerInput.value=String(prob.answer===0?1:0);submit();skip();assert(state==='ask','fell into the lava and came back');draw();
for(let i=0;i<5&&state!=='solved';i++){answerInput.value=String(prob.answer);submit();skip()}assert(elements.next.textContent==='🏰 Castle cleared! →','castle cleared');
backToMap();assert(state==='map-walk','castle celebration');skip();
assert(state==='round'&&castleFlag===1&&!elements['round-done'].hidden&&elements['round-list'].children.length===10,'course summary lists ten levels');
draw();
// Grown-ups report and erasing the memory.
openReport();assert(elements.report.open&&elements['report-body'].children.length>4&&elements['report-title'].textContent==='Practice report · Sam · Number line','report filled');
resetMemory();assert(model.n>0&&elements['reset-memory'].textContent==='Click again to erase','first click only arms');resetMemory();assert(model.n===0&&JSON.parse(store.superLeoNumberJump).players[samId].learner.n===0,'second click erases');
newRound();assert(state==='map-walk'&&results.length===0&&elements['round-done'].hidden,'play again');
// ----- A second player: Princess Blyth -----
const samStars=me.stars;openPlayers();assert(elements.players.open&&!elements['player-list'].hidden&&elements['player-list'].children.length===1&&!elements['close-players'].hidden,'player list with Sam');
elements['add-player'].onclick();assert(!elements['player-edit'].hidden&&!elements['cancel-player'].hidden&&elements['hero-choices'].children.length===2,'new player form with two characters');
elements['player-name'].value='Mia';elements['hero-choices'].children[1].onclick();assert(pickedHero==='blyth','picked the princess');savePlayer();
assert(me.name==='Mia'&&me.hero==='blyth'&&heroName()==='Princess Blyth'&&me.stars===0&&model.n===0&&elements.settings.open,'Mia plays as Princess Blyth with her own stars and memory');
const miaId=me.id;elements.settings.open=false;skip();draw();playLevel();draw();answerInput.value=String(prob.answer);submit();
assert(/Watch Princess Blyth hop/.test(elements.feedback.textContent)&&me.stars===1&&family.players[samId].stars===samStars,'messages use her character; stars are hers');
draw();skip();
// Princess Blyth is drawn like Super L.E.O.: flat blocks, side view facing right, the same size, no outline.
function drawn(id){const rects=[],was=ctx;ctx={set fillStyle(c){this.c=c},get fillStyle(){return this.c},fillRect(x,y,w,h){rects.push({x,y,w,h,c:this.c})}};try{heroArt(id)}finally{ctx=was}return rects}
const leoBox=drawn('leo'),blyth=drawn('blyth'),box=r=>[Math.min(...r.map(q=>q.x)),Math.max(...r.map(q=>q.x+q.w)),Math.max(...r.map(q=>q.y+q.h))];
assert(JSON.stringify(box(blyth))===JSON.stringify(box(leoBox))&&Math.min(...blyth.map(q=>q.y))>=-33,'same size as Super L.E.O.: '+box(blyth)+' vs '+box(leoBox));
assert(!blyth.some(q=>q.c==='#241a1a')&&blyth.length<60,'no dark outline around her (the old sprite outlined every pixel in #241a1a)');
assert(blyth.some(q=>q.c==='#2f8a3e')&&blyth.some(q=>q.c==='#f6bf95'&&q.y<-27),'green dress, and an elf ear that pokes up out of her hair');
assert(blyth.some(q=>q.c==='#26343c'&&q.x>0),'her eye is on the right: a side view facing right, like Super L.E.O.');
// Switch back to Sam from the list.
openPlayers();elements['player-list'].children[0].children[0].onclick();assert(me.id===samId&&!elements.players.open&&elements['player-chip'].textContent==='👤 Sam'&&store.superLeoMathPlayer===samId,'switched back to Sam');
// Rename Mia, then remove her (two clicks).
openPlayers();editPlayer(miaId);assert(elements['player-name'].value==='Mia'&&!elements['remove-player'].hidden,'edit form filled');
const c0=family.players[miaId].changes;elements['player-name'].value='Mia B';savePlayer();assert(family.players[miaId].name==='Mia B'&&family.players[miaId].changes===c0+1&&me.id===samId,'renamed; counts as a change');
editPlayer(miaId);removePlayer();assert(family.players[miaId].name&&elements['remove-player'].textContent==='Click again to remove','first click arms');removePlayer();
assert(family.players[miaId].deleted&&NJ.roster(family).length===1&&elements['player-list'].children.length===1,'removed');elements.players.open=false;
// A player from an old save has no name yet: choosing them asks for one.
family.players.p1=NJ.player({stars:2,changes:1},'p1');openPlayers();choosePlayer('p1');assert(editing==='p1'&&!elements['player-edit'].hidden,'an unnamed player is asked for a name');
elements['player-name'].value='Old save';savePlayer();assert(me.id===samId&&family.players.p1.name==='Old save','named');delete family.players.p1;elements.players.open=false;keepLocal();
// Reloading keeps players and memory.
const again=readFamily();assert(again.players[samId].name==='Sam'&&again.players[miaId].deleted,'reload');
// ----- Ten frames -----
const lineN=models.line.n;newRound(me.courses.line.results.slice(0,3));saveCourse();
setMode('frames');assert(opts.mode==='frames'&&model===models.frames&&elements['map-name'].textContent==='TEN FRAME ISLAND','ten frames has its own memory and island');
const lineCourse=me.courses.line.results.length;assert(me.courses.frames.key==='frames|add|10|10'&&me.courses.frames.results.length===0&&results.length===0,'switching games starts a ten frames course');
assert(JSON.parse(store.superLeoNumberJump).players[samId].settings.mode==='frames','game choice saved for Sam');
for(const max of NJ.maxes){const l=makeFrames(max);const a=l.cell(1),z=l.cell(l.cap);assert(a.x-l.C/2-44>l.ledgeX+l.ledgeW+60&&z.x+l.C/2+44<VW-20&&z.y+l.C/2<l.ground-30&&a.y-l.C/2>200,'frames fit '+max);assert(l.cell(6).y>l.cell(5).y&&l.cell(6).x===l.cell(1).x,'second row '+max)}
assert(makeFrames(20).cap===20&&makeFrames(20).cell(11).x>makeFrames(20).cell(10).x+makeFrames(20).C,'two frames for 20');
skip();playLevel();assert(L.frames&&L.kind==='foe'&&L.cap===10&&state==='ask'&&cells.length===11&&lvl.goal===10,'ten frame level fills the monster up to 10');draw();
function forceF(p,kind='foe',max=10){L=makeFrames(max,false,kind);lvl={start:p.start,goal:kind==='foe'?max:0,steps:3,pos:p.start,step:0,first:true,wrong:[],done:[]};setupFrames();prob=p;stepCells=cells.slice();support=NJ.support(model,p,'frames');leo=startSpot();renderEquation();state='ask';tries=0;wrongs=[];hint=false;queue=[];seg=null;drop=null;blink=0}
forceF(p34);assert(cells.filter(c=>c==='own').length===3&&cells[3]==='own'&&!cells[4],'the monster starts with 3');
const c7=L.cell(7);canvas.listeners.pointerdown({clientX:c7.x,clientY:c7.y});assert(answerInput.value==='7','tapping square 7 answers 7');
answerInput.value='8';submit();assert(state==='fall'&&tries===1,'wrong answer');
for(let i=0;i<50;i++)tick(.05);assert(marks.length===5&&marks.every(m=>m.bad)&&cells.filter(c=>c==='star').length===5,'threw five star balls to make 8');draw();
for(let i=0;i<25;i++)tick(.05);assert(drop&&drop.i==='ledge','ledge crumbles');for(let i=0;i<20;i++)tick(.05);assert(leo.y>L.liquid&&drop.y>0,'falls into the water');draw();
skip();assert(state==='ask'&&marks.length===0&&!cells.includes('star')&&!drop&&blink>0&&leo.y===L.ledgeTop,'back on the ledge with the frame reset');
assert(elements.feedback.textContent==='So close! Count each one as it lands.','frame message: '+elements.feedback.textContent);
answerInput.value='2';submit();for(let i=0;i<12;i++)tick(.05);assert(!cells[3]&&cells[2]==='own','a wrong-way answer busts a counter');skip();
assert(hint&&elements.feedback.textContent==='Oops! + means put more in. Count the dotted spots.','wrong way: '+elements.feedback.textContent);draw();
answerInput.value='7';submit();assert(state==='run'&&model.n===1&&model.facts[NJ.key(p34)].answers.join()==='8,2'&&models.line.n===lineN,'recorded in the ten frames memory only');
for(let i=0;i<45;i++)tick(.05);assert(cells.filter(c=>c==='star').length===4&&glowCells,'four star balls fill it to 7');draw();
skip();assert(state==='ask'&&prob.start===7&&foe.k===0&&cells.filter(Boolean).length===7,'the stars stay; the next problem starts from 7');
for(let i=0;i<4&&state!=='solved';i++){answerInput.value=String(prob.answer);submit();skip()}
assert(state==='solved'&&foe.k===1&&leo.y===L.ground&&cells.filter(Boolean).length===10&&/beat the monster/.test(elements.feedback.textContent),'the full frame beats the monster');
// Taking away busts blocks off a friend's cage, down to 0.
opts=NJ.settings({...opts,op:'sub'});backToMap();skip();playLevel();forceF(p73,'cage');assert(cells.filter(c=>c==='block').length===7,'seven blocks');draw();
answerInput.value='10';submit();for(let i=0;i<32;i++)tick(.05);assert(cells.filter(c=>c==='block').length===10,'wrong way adds blocks');skip();
assert(elements.feedback.textContent.startsWith('Oops, more blocks! − means take some away.'),'more blocks message');
answerInput.value='15';submit();skip();assert(elements.feedback.textContent.startsWith("15 won't fit in the ten frame!"),'too many');
answerInput.value='4';submit();for(let i=0;i<30;i++)tick(.05);assert(cells.filter(c=>c==='block').length===4&&marks.length===3,'busted three');draw();
skip();assert(state==='ask'&&prob.start===4&&cageK===0,'next problem from 4 blocks');
for(let i=0;i<4&&state!=='solved';i++){answerInput.value=String(prob.answer);submit();skip()}
assert(state==='solved'&&cageK===1&&buddy.y===L.ground&&!cells.includes('block')&&/friend is free/.test(elements.feedback.textContent),'the last block busted frees the friend');draw();
// How many more?
opts=NJ.settings({...opts,op:'missing'});backToMap();skip();playLevel();forceF(m25);assert(elements.equation.children[2]===answerInput,'missing number box');
answerInput.value='7';submit();skip();assert(elements.feedback.textContent.startsWith('7 is how many in all'),'gave the total');
answerInput.value='5';submit();skip();assert(state==='ask'&&cells.filter(c=>c==='star').length===5,'five more make 7');
// Two ten frames for numbers to 20.
opts=NJ.settings({...opts,op:'add',max:20});forceF(find('add',8,5),'foe',20);lvl.steps=4;draw();answerInput.value='13';submit();skip();assert(state==='ask'&&prob.start===13&&cells[13]==='star'&&cells[11]==='star'&&!cells[14],'8 + 5 fills into the second frame');opts=NJ.settings({...opts,max:10});
opts=NJ.settings({...opts,op:'add'});
// "Both" in ten frames: monster levels and cage levels take turns.
opts=NJ.settings({...opts,op:'mix'});const kinds=[];for(const n of [0,1]){results.length=n;state='map';playLevel();kinds.push(L.kind)}assert(kinds.join()==='foe,cage','both: monster, then cage');opts=NJ.settings({...opts,op:'add'});results.length=0;
// The castle boss.
newRound();guard=0;while(results.length<opts.round-1&&guard++<50){backToMap();skip();playLevel();for(let i=0;i<5&&state!=='solved';i++){answerInput.value=String(prob.answer);submit();skip()}}
backToMap();skip();playLevel();assert(L.castle&&L.frames,'ten frame castle');draw();answerInput.value=String(prob.answer===0?1:0);submit();skip();assert(state==='ask','fell into the lava');
for(let i=0;i<5&&state!=='solved';i++){answerInput.value=String(prob.answer);submit();skip()}assert(elements.next.textContent==='🏰 Castle cleared! →','boss beaten');forceF(p73,'cage');draw();
openReport();assert(elements['report-title'].textContent==='Practice report · Sam · Ten frames'&&elements['reset-memory'].textContent==='Erase Sam’s ten frames memory','ten frames report');
resetMemory();resetMemory();assert(model.n===0&&models.line.n===lineN,'erasing ten frames keeps the number line memory');
const framesCourse=results.length;setMode('line');assert(opts.mode==='line'&&model===models.line&&elements['map-name'].textContent==='NUMBER ISLAND','back to the number line');
assert(lineCourse===3&&results.length===3&&hero.x===MAPS[10][3][0]&&me.courses.frames.results.length===framesCourse,'each game keeps its own place on the map ('+lineCourse+' and '+framesCourse+')');
'page ok';
'''
# Progress shared through the Home Assistant app. Each step runs after the last step's promises settle.
sync=[r'''
assert(shared.state==='local'&&/this browser/.test(elements['save-status'].textContent),'no Home Assistant: saved in this browser');
const ha={rev:0,data:null,down:false,puts:0};
function resp(status,body){return {status,ok:status<300,json:()=>Promise.resolve(JSON.parse(JSON.stringify(body)))}}
fetchImpl=(url,o={})=>{
 assert(url==='api/math','relative address, so it works under the ingress path');if(ha.down)return Promise.reject(Error('down'));
 if(o.method!=='PUT')return Promise.resolve(resp(200,{rev:ha.rev,data:ha.data}));
 assert(o.headers['X-Game-Save']==='1','save header');const b=JSON.parse(o.body);ha.puts++;
 if(b.base!==ha.rev)return Promise.resolve(resp(409,{rev:ha.rev,data:ha.data}));
 ha.rev++;ha.data=b.data;return Promise.resolve(resp(200,{rev:ha.rev}));
};
newRound();pullShared();''',r'''
assert(shared.on&&ha.rev===1&&ha.data.players[samId].changes===me.changes&&ha.data.players[samId].name==='Sam'&&ha.data.players[samId].learner.n===models.line.n,'an empty Home Assistant copy gets this device\'s players');
assert(shared.state==='saved'&&/Home Assistant/.test(elements['save-status'].textContent),'says it is saved on Home Assistant');
// Another device: Sam played more and switched to ten frames there, and Ava joined as the princess.
const sam=ha.data.players[samId];ha.data.players[samId]={...sam,stars:99,changes:sam.changes+5,settings:{...sam.settings,mode:'frames'},frames:{...sam.frames,n:42}};
ha.data.players.ava={id:'ava',name:'Ava',hero:'blyth',stars:4,changes:3,created:5};ha.rev=2;
pullShared();''',r'''
assert(me.id===samId&&me.stars===99&&opts.mode==='frames'&&model===models.frames&&model.n===42&&elements['map-name'].textContent==='TEN FRAME ISLAND','takes Sam\'s newer progress from the other device');
assert(family.players.ava.name==='Ava'&&JSON.parse(store.superLeoNumberJump).players.ava.hero==='blyth'&&ha.puts===1,'Ava arrives; nothing new to send back');
// Two children at once: Ava answers on her device while Sam answers here. Neither loses anything.
ha.data.players.ava={...ha.data.players.ava,stars:5,changes:4};ha.rev=3;me.stars++;writeSaved();''',r'''
assert(ha.rev===4&&ha.data.players.ava.stars===5&&ha.data.players[samId].stars===100&&family.players.ava.stars===5,'a refused save merges player by player and goes in again');
// Sam played on another device too and is further ahead there: this device takes that copy.
ha.data.players[samId]={...ha.data.players[samId],stars:7,changes:me.changes+10};ha.rev=9;writeSaved();''',r'''
assert(me.stars===7&&ha.rev===9&&elements.stars.textContent==='⭐ 7','a refused save takes the newer copy of this player');
// Home Assistant goes away: keep playing, then catch up.
ha.down=true;me.stars++;const t0=timers;writeSaved();''',r'''
assert(shared.state==='offline'&&/Can.t reach/.test(elements['save-status'].textContent)&&timers>t0,'offline: kept on this device, retry scheduled');
ha.down=false;pullShared();''',r'''
assert(ha.data.players[samId].stars===8&&ha.data.players[samId].changes===me.changes&&shared.state==='saved','sent when Home Assistant is back');
// A new device: nobody yet, so it asks; the family's players appear when the shared copy arrives.
family=NJ.family(null);me=null;openPlayers();assert(editing==='new','a new device asks for a first player');pullShared();''',r'''
assert(editing===null&&elements['player-list'].children.length===2&&!elements['player-list'].hidden,'the family\'s players appear on the new device');
choosePlayer(samId);assert(me.id===samId&&me.stars===8&&!elements.players.open,'Sam picks up where he left off');
'All checks passed: math problems, levels, learning models, players, number line, ten frames, spelling, grammar, map, castle, report, Home Assistant sync';
''']
src='\n'.join((dist/f).read_text() for f in ['words-core.js','math-core.js','math.js','words.js'])
def run(code):
    e=ctypes.c_void_p();s=j.JSStringCreateWithUTF8CString(code.encode());r=j.JSEvaluateScript(c,s,None,None,1,ctypes.byref(e))
    st=j.JSValueToStringCopy(c,e.value or r,None);buf=ctypes.create_string_buffer(4096);j.JSStringGetUTF8CString(st,buf,4096)
    if e.value:print(buf.value.decode());raise SystemExit(1)
    return buf.value.decode()
words_core=r'''// ----- Spelling and grammar: banks and the core -----
const WJ_=window.WordJump;
for(const w of WJ_.spellBank)assert(/^[a-z]{1,12}$/.test(w.word)&&w.sentence.includes('~')&&w.stage>=1&&w.stage<=5,'spelling word '+w.word);
assert([1,2,3,4,5].every(st=>WJ_.spellBank.filter(w=>w.stage===st).length>=25),'25+ words at every word level');
for(const g of WJ_.grammarItems)assert(g.answer.length&&g.answer.every(i=>i>=0&&i<g.tiles.length)&&g.tiles.length<=9&&g.fixed&&g.ask,'grammar item '+g.key);
assert(new Set(WJ_.grammarItems.map(g=>g.key)).size===WJ_.grammarItems.length,'grammar keys are unique');
for(const sk of ['caps','sound','parts','forms'])for(let st=1;st<=5;st++)assert(WJ_.pool('grammar',{skills:[sk]},st).length>=2,'enough '+sk+' items at level '+st);
assert(WJ_.stages.every(s=>!/grade|kinder/i.test(s.name)),'level names never mention grades');
const capsItem=WJ_.grammarItems.find(g=>g.sentence==='My friend sam likes pizza.');assert(capsItem.tiles[capsItem.answer[0]]==='sam'&&capsItem.fixed==='My friend Sam likes pizza.','capital letter item');
const partsItem=WJ_.grammarItems.find(g=>g.skill==='parts'&&g.sub==='n'&&g.sentence==='The hungry bear ate berries.');assert(partsItem.answer.map(i=>partsItem.tiles[i]).join()==='bear,berries','every noun counts');
const commaItem=WJ_.grammarItems.find(g=>g.sub==='comma'&&g.sentence.startsWith('Yes'));assert(commaItem.tiles[commaItem.answer[0]]==='Yes'&&commaItem.fixed==='Yes, I can come to the party.','comma item');
const ws=WJ_.settings({stage:'9',source:'x',skills:[]});assert(ws.stage==='auto'&&ws.source==='both'&&ws.skills.length===4&&WJ_.settings({stage:'3',skills:['parts','nope']}).skills.join()==='parts','word settings fall back');
const mineList=WJ_.parseList('Ship, frog\nrocket: The Rocket flew to space.\nbad word!, toolongwordhere\nship');assert(mineList.map(w=>w.word).join()==='ship,frog,rocket'&&mineList[2].sentence==='The ~ flew to space.'&&mineList.every(w=>w.custom),'our own list');
assert(WJ_.pool('spell',{source:'mine'},2,'rocket').length===1&&WJ_.pool('spell',{source:'mine'},2,'').length>20&&WJ_.pool('spell',{source:'both'},2,'rocket').some(w=>w.custom),'word sources (an empty list falls back to game words)');
assert(WJ_.pool('spell',{},3,'').every(w=>w.stage===3||w.stage===2),'a level plus the one below for review');
const sp=w=>WJ_.spellBank.find(x=>x.word===w);
assert(WJ_.mistake(sp('jump'),{pos:2,got:'n'})==='other'&&WJ_.mistake(sp('cake'),{pos:3,got:'a'})==='silent-e'&&WJ_.mistake(sp('ship'),{pos:2,got:'e'})==='vowel'&&WJ_.mistake(sp('bed'),{pos:0,got:'d'})==='flip'&&WJ_.mistake(sp('cat'),{pos:0,got:'k'})==='sound'&&WJ_.mistake(sp('sleep'),{pos:3,got:'a'})==='double','spelling slips');
assert(WJ_.mistake(partsItem,0)==='took-other'&&WJ_.mistake(partsItem,3)==='took-v','parts of speech slips');
let wm=WJ_.learner(null,'spell');const fresh2=WJ_.chance(wm,sp('ship'));
for(let i=0;i<3;i++)WJ_.record(wm,sp('ship'),{wrong:[{pos:2,got:'e'}]});
assert(WJ_.chance(wm,sp('ship'))>.5&&WJ_.chance(wm,sp('ship'))>fresh2&&wm.facts['w:ship'].answers[0]==='e for i'&&wm.facts['w:ship'].mistakes.vowel===3,'missed words are remembered');
let wh=0;const list2=WJ_.pool('spell',{source:'built'},2,'');for(let i=0;i<2000;i++)if(WJ_.pick(wm,list2,{rng}).word==='ship')wh++;assert(wh/2000>3/list2.length,'missed words come up more often: '+wh);
assert(WJ_.pick(wm,list2,{hard:true}).word==='ship','the castle takes the trickiest word');
const dec=WJ_.decoys('ship',3,rng);assert(dec.length===3&&dec.every(c=>!'ship'.includes(c)),'decoy letters are not in the word');
assert(WJ_.tip(wm,sp('ship')).level===2&&/middle sound/.test(WJ_.tip(wm,sp('ship')).tip),'tailored spelling tip');
// "Let the game choose": nine right moves up, many misses move down, within 1–5.
const up={log:Array(9).fill({y:0})},down={log:Array(9).fill({y:1})};
assert(WJ_.nextStage(up,2,0)===3&&WJ_.nextStage(up,5,0)===5&&WJ_.nextStage(down,2,0)===1&&WJ_.nextStage(down,1,0)===1&&WJ_.nextStage({log:Array(5).fill({y:0})},2,0)===2&&WJ_.nextStage(up,2,5)===2,'word level moves quietly, only after nine answers');
'words core ok';
'''
words_page=r'''// ----- Spelling on the page -----
elements.report.open=false;elements.settings.open=false;setMode('spell');assert(opts.mode==='spell'&&model===models.spell&&elements['map-name'].textContent==='LETTER ISLAND'&&elements.hint.textContent==='💡 Peek','spelling mode');
skip();playLevel();assert(L.words&&prob.type==='spell'&&lvl.steps===2&&state==='ask'&&elements.pad.hidden&&elements.go.hidden,'a spelling level: two words at the first word level, no number pad');
assert(spoken.length&&spoken[spoken.length-1].startsWith(prob.word+'.'),'the word is read aloud');
assert(W.tiles.length===prob.word.length+(prob.word.length<=3?2:3)&&[...prob.word].every(c=>W.tiles.some(t=>t.t===c)),'tiles hold the letters plus a few extra');draw();
function forceSpell(word){prob=WJ_.spellBank.find(w=>w.word===word);W.tiles=[...word,'z','q'].map(t=>({t,used:false,gone:false,choice:-1}));L=makeTiles(W.tiles.map(x=>x.t),false);leo={x:L.x(0),y:L.top,face:1};W.pos=0;W.at=0;W.helper=false;W.peek=false;tries=0;wrongs=[];hint=false;state='ask';support={level:0,tip:''};renderWord()}
forceSpell('ship');lvl.items=[prob];
typeLetter('s');assert(state==='run','hops to the S');skip();assert(state==='ask'&&W.pos===1&&W.at===1&&W.tiles[0].used&&Math.abs(leo.x-L.x(1))<1,'S done, standing on its tile');
const slotsNow=elements.equation.children[1].children;assert(slotsNow.length===4&&slotsNow[0].textContent==='s'&&slotsNow[1].textContent==='','letter boxes fill in');
typeLetter('x');assert(state==='ask'&&tries===0&&/no X/.test(elements.feedback.textContent),'a letter that is not there is not a try');
chooseTile(5);assert(state==='fall'&&tries===1,'Z is wrong');skip();
assert(state==='ask'&&W.tiles[4].gone&&W.at===1&&Math.abs(leo.x-L.x(1))<1&&/Not Z/.test(elements.feedback.textContent),'the Z tile crumbled; back on the S');
chooseTile(6);skip();assert(tries===2&&W.helper&&helperTile()===2&&/glowing/.test(elements.feedback.textContent),'after two misses the next tile glows');draw();
const sBefore=me.stars;for(const c of 'hip')typeLetter(c),skip();
assert(model.facts['w:ship'].missed===1&&model.facts['w:ship'].answers.join()==='z for h,q for h'&&me.stars===sBefore,'misses remembered, no star');
assert(lvl.step===1&&state==='ask'&&prob.word!=='ship'&&W.pos===0,'on to the second word');
const second=prob.word;for(const c of second)typeLetter(c),skip();
assert(state==='solved'&&flagRise===1&&me.stars===sBefore+1&&results[results.length-1].text===`ship · ${second}`,'second word spelled; up the flagpole: '+results[results.length-1]?.text);
assert(me.courses.spell.results.length===1&&JSON.parse(store.superLeoNumberJump).players[samId].spell.n===model.n,'spelling progress and map position saved');
// Peek shows the word and counts as a hint.
backToMap();skip();playLevel();peekWord();assert(hint&&W.peek&&elements.equation.children[1].textContent===prob.word,'peek shows the word');
// Our own list.
me.words='rocket: The rocket flew.';opts=NJ.settings({...opts,words:{...opts.words,source:'mine'}});lvl.items=[];nextWord();
assert(prob.word==='rocket'&&prob.custom&&spoken[spoken.length-1]==='rocket. The rocket flew. rocket.','words from our own list, read with their sentence');
opts=NJ.settings({...opts,words:{...opts.words,source:'both'}});
// ----- Grammar -----
setMode('grammar');skip();playLevel();assert(L.words&&prob.type==='grammar'&&elements.hint.textContent==='💡 Hint'&&model===models.grammar,'a grammar level');draw();
function forceGrammar(item){prob=item;W.tiles=item.tiles.map((t,i)=>({t,used:false,gone:false,choice:i}));L=makeTiles(item.tiles,false);leo={x:L.x(0),y:L.top,face:1};W.at=0;W.helper=false;tries=0;wrongs=[];hint=false;state='ask';support={level:0,tip:''};renderWord()}
lvl={steps:3,step:0,first:true,wrong:[],done:[],items:[capsItem]};forceGrammar(capsItem);
assert(elements.equation.children[1].textContent==='My friend sam likes pizza.','the sentence in the sky');
chooseTile(2);skip();assert(W.tiles[1].gone&&/capital/.test(elements.feedback.textContent),'wrong word: a capital-letter tip');
docListeners.keydown({key:'3',preventDefault:noop});assert(state==='run','typing 3 picks the third word');skip();
assert(model.facts[capsItem.key].missed===1&&lvl.step===1&&state==='ask','fixed: on to the next sentence');
forceGrammar(partsItem);partsItem.sub='n';chooseTile(1);skip();assert(/“The” is not a noun/.test(elements.feedback.textContent),'parts-of-speech message');
chooseTile(5);skip();assert(lvl.step===2,'berries is a noun too');
// Choices are shuffled; each tile still knows which choice it is.
const soundItem=WJ_.grammarItems.find(g=>g.skill==='sound'&&g.tiles.length===3);lvl.items.push(soundItem);
for(let k=0;k<4;k++){nextWord();if(prob.skill!=='parts')break}
assert(W.tiles.every(t=>prob.tiles[t.choice]===t.t),'tiles keep their choice');
chooseTile(W.tiles.findIndex(t=>prob.answer.includes(t.choice))+1);skip();assert(state==='solved'&&me.courses.grammar.results.length===1,'three sentences: level done');
// Grammar skills from settings.
opts=NJ.settings({...opts,words:{...opts.words,skills:['forms']}});backToMap();skip();playLevel();assert(prob.skill==='forms','only the chosen skills');
// "Let the game choose" moves the word level after a finished level, and says nothing.
me.stages.grammar=1;me.stageAt.grammar=0;model.log=Array(9).fill({k:'x',y:0});adjustStage();assert(me.stages.grammar===2&&wordStage()===2,'nine right answers: up a level');
const said=elements.feedback.textContent;model.log=model.log.concat(Array(9).fill({k:'x',y:1}));adjustStage();assert(me.stages.grammar===1&&elements.feedback.textContent===said,'many misses: quietly down again');
opts=NJ.settings({...opts,words:{...opts.words,stage:4}});adjustStage();assert(me.stages.grammar===1&&wordStage()===4,'a chosen level stays put');
// Report.
openReport();const reportText=elements['report-body'].children.map(c=>c.textContent+c.children.map(x=>x.textContent).join(' ')).join(' ');
assert(elements['report-title'].textContent==='Practice report · Sam · Grammar'&&/Word level: 🐬 Dolphin/.test(reportText)&&/sentences answered/.test(reportText)&&!/grade/i.test(reportText.replace('Grades are never shown','')),'grammar report, no grades');
elements.report.open=false;setMode('line');
'words page ok';
'''
assert 'grade' not in (dist/'math.html').read_text().lower(), 'the page never mentions grades'
run(stub+src+tests+page)
run(words_core)
run(words_page)
for step in sync:out=run(step)
print(out)
