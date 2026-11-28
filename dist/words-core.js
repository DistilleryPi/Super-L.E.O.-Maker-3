'use strict';
// Spelling and grammar for Super L.E.O. Learning: the word banks, the questions made from them, and a
// practice memory like the math one. No page code here, so tests can load it alone.
//
// Material runs from kindergarten to grade 5 in five word levels. Players only ever see the level
// names (Shell … Whale), never a grade, so nobody feels behind. "Let the game choose" moves a player
// up or down quietly. Canadian spelling (colour, favourite, neighbour).
(function(root){
 const stages=[{id:1,name:'🐚 Shell'},{id:2,name:'⭐ Starfish'},{id:3,name:'🐢 Turtle'},{id:4,name:'🐬 Dolphin'},{id:5,name:'🐋 Whale'}];
 const skills=[{id:'caps',name:'Capitals & punctuation'},{id:'sound',name:'Sound-alike words'},{id:'parts',name:'Parts of speech'},{id:'forms',name:'Word forms'}];
 const sources=['both','built','mine'];

 // ----- Spelling words: word|sentence, with ~ where the word goes -----
 const SPELL={
  1:'cat|The ~ says meow.;dog|The ~ wags its tail.;sun|The ~ is hot.;hat|I wear a ~ on my head.;red|A fire truck is ~.;big|An elephant is ~.;run|I can ~ fast.;sit|Please ~ down.;pig|The ~ rolls in the mud.;bed|I sleep in my ~.;cup|I drink from a ~.;fox|The ~ has a bushy tail.;bus|We ride the ~ to school.;map|The ~ shows the way.;hop|Frogs ~ on lily pads.;ten|I have ~ toes.;the|Look at ~ moon.;and|I like cats ~ dogs.;see|I can ~ a bird.;can|I ~ jump high.;you|I love ~.;is|The sky ~ blue.;up|The balloon floats ~.;we|Can ~ play now?;look|~ at the stars!;like|I ~ ice cream.;go|Let’s ~ outside.;mom|My ~ gives me a hug.;dad|My ~ reads me a story.;yes|~, I want to play.',
  2:'ship|The ~ sails on the sea.;fish|A ~ swims in the pond.;chin|I rest my ~ on my hand.;frog|The ~ jumps into the pond.;stop|We ~ at the red light.;jump|I can ~ over the rope.;hand|Raise your ~ to ask.;milk|I drink ~ with lunch.;cake|We ate ~ at the party.;bike|I ride my ~ to the park.;home|We walk ~ after school.;rain|The ~ makes puddles.;tree|A bird sits in the ~.;play|Let’s ~ a game.;boat|We row the ~ across the lake.;green|Grass is ~.;black|The night sky is ~.;sleep|Bears ~ all winter.;they|~ are my friends.;said|Mom ~ it is time for bed.;have|I ~ a red ball.;what|~ is your name?;when|~ do we eat?;come|Please ~ to my party.;some|May I have ~ grapes?;were|We ~ at the beach.;house|My ~ has a blue door.;out|Let the cat ~.;snow|We built a fort in the ~.;duck|The ~ says quack.',
  3:'because|I wore boots ~ it was raining.;friend|My best ~ lives next door.;could|I ~ see the mountains.;would|~ you like some tea?;people|Many ~ came to the show.;again|Read it ~, please.;before|Wash your hands ~ you eat.;after|We play ~ dinner.;light|Turn on the ~.;night|Owls hunt at ~.;kitchen|Dad cooks in the ~.;catch|Can you ~ the ball?;happy|The puppy is ~ to see me.;running|The kids are ~ in the field.;jumped|The cat ~ onto the bed.;babies|The ~ are sleeping.;school|We learn at ~.;water|Plants need ~ to grow.;lunch|We eat ~ at noon.;party|We had a birthday ~.;family|My ~ eats dinner together.;garden|We grow carrots in the ~.;rabbit|The ~ hops in the grass.;window|Look out the ~.;colour|Blue is my favourite ~.;teacher|Our ~ reads us a story.;sister|My ~ likes to draw.;brother|My ~ is taller than me.;first|I was ~ in line.;which|~ hat is yours?',
  4:'beautiful|The sunset is ~.;different|Every snowflake is ~.;important|Sleep is ~ for growing.;though|It was cold, ~ we still played.;through|We walked ~ the forest.;thought|I ~ about my answer.;caught|She ~ the fly ball.;enough|We have ~ chairs for everyone.;laugh|His jokes make me ~.;answer|I know the ~!;castle|The king lives in a ~.;island|We took a boat to the ~.;knee|I scraped my ~.;knife|Use a ~ to cut the bread.;wrong|That is the ~ way.;careful|Be ~ on the ice.;unhappy|The lost puppy looked ~.;quickly|The rabbit ran ~.;finally|We ~ reached the top.;carried|He ~ the heavy box.;stopped|The rain ~ at noon.;biggest|That is the ~ pumpkin.;weather|The ~ is sunny today.;favourite|Pizza is my ~ food.;library|We borrow books from the ~.;surprise|We planned a ~ party.;breakfast|I eat ~ every morning.;minute|Wait a ~, please.;guess|Can you ~ my number?;neighbour|Our ~ has a big dog.',
  5:'necessary|Water is ~ for life.;separate|Keep the eggs ~ from the flour.;environment|We protect the ~.;temperature|The ~ dropped below zero.;government|The ~ makes laws.;restaurant|We ate at a ~.;calendar|Mark the date on the ~.;business|She runs a small ~.;definitely|I will ~ be there.;experience|The trip was a great ~.;character|The main ~ is a brave girl.;measure|We ~ the table with a tape.;imagine|~ a dragon in the sky.;decision|It was a hard ~.;describe|~ your favourite place.;knowledge|Books give us ~.;mystery|The missing cookie is a ~.;adventure|We went on an ~ in the woods.;believe|I ~ in you.;receive|Did you ~ my letter?;ceiling|A spider hangs from the ~.;height|We measured the tree’s ~.;weird|That sound was ~.;ancient|The castle is ~.;probably|It will ~ snow tonight.;question|May I ask a ~?;especially|I love fruit, ~ mangoes.;straight|Draw a ~ line.;science|We did an experiment in ~ class.'};
 const spellBank=Object.entries(SPELL).flatMap(([st,list])=>list.split(';').map(e=>{const [word,sentence]=e.split('|');return spellItem(word,sentence,+st,false)}));
 function spellItem(word,sentence,stage,custom){return {type:'spell',word,sentence:sentence||'',stage,custom,key:'w:'+word,text:word}}

 // A grown-up's own list: one word per line or comma, optionally "word: a sentence using it".
 function parseList(text){
  const out=[],seen=new Set();
  for(const raw of String(text||'').split(/[\n,;]+/)){
   const [w,...rest]=raw.split(':'),word=w.trim().toLowerCase(),said=rest.join(':').trim();
   if(!/^[a-z]{1,12}$/.test(word)||seen.has(word))continue;seen.add(word);
   const re=new RegExp('\\b'+word+'\\b','i'),sentence=said&&re.test(said)?said.replace(re,m=>m[0]===m[0].toUpperCase()?'~':'~'):'';
   out.push(spellItem(word,sentence,0,true));
   if(out.length>=60)break;
  }
  return out;
 }

 // ----- Grammar -----
 // caps: the word in *stars* needs a capital. Commas: a * after the word that needs one.
 const CAPS='1|My friend *sam* likes pizza.;1|Tomorrow *i* will go swimming.;1|Our dog is named *max*.;1|*my* cat is orange.;1|Can *i* have a turn?;2|*we* went to the zoo.;2|I live next to *mia*.;2|The cat and *i* played.;2|*the* sun is bright.;3|We go swimming on *monday*.;3|My birthday is in *june*.;3|We visited *vancouver* last summer.;3|School starts in *september*.;4|We ate turkey on *thanksgiving*.;4|We drove to *calgary*.;4|My uncle lives in *ontario*.;5|She speaks *french* and English.;5|We learned about *mars* in science.;5|My cousin moved to *japan*.;5|Every *friday* we have music.';
 const ENDS='1|I like apples|.;1|Where is my hat|?;1|Watch out|!;1|The dog is sleeping|.;1|Can you help me|?;2|What time is it|?;2|We won the game|!;2|My shoes are blue|.;2|Do you like snow|?;2|Look at that rainbow|!;3|How many cookies are left|?;3|I can’t believe it|!;3|The bus comes at eight|.';
 const COMMAS='4|I packed socks* shirts and a hat.;4|Yes* I can come to the party.;4|We saw lions* tigers and bears.;4|After lunch* we played tag.;5|When the bell rang* we lined up.;5|Mom* can I have a snack?;5|On Saturday morning* we went fishing.;5|If it snows* we will build a fort.';
 // sound-alike and word forms: sentence with ___ | right word | wrong words
 const SOUND='1|I have ___ dogs.|two|to,too;1|Can I come ___?|too|to,two;1|We went ___ the park.|to|too,two;2|The cat is over ___.|there|their,they’re;2|They lost ___ ball.|their|there,they’re;2|___ going to the zoo.|They’re|Their,There;2|I can ___ you calling.|hear|here;2|Come over ___.|here|hear;2|We swim in the ___.|sea|see;2|I ___ a rainbow.|see|sea;3|Is this ___ coat?|your|you’re;3|___ my best friend.|You’re|Your;3|I ___ the answer.|know|no;3|There is ___ milk left.|no|know;3|I want to ___ a new book.|buy|by,bye;3|We walked ___ the lake.|by|buy,bye;3|I ___ three slices of pizza.|ate|eight;3|We have ___ puppies.|eight|ate;4|The dog wagged ___ tail.|its|it’s;4|___ raining outside.|It’s|Its;4|Please ___ your name here.|write|right;4|Turn ___ at the corner.|right|write;4|___ jacket is this?|Whose|Who’s;4|___ coming to dinner?|Who’s|Whose;4|Our team ___ the game.|won|one;4|I ___ the answer all along.|knew|new;5|My brother is taller ___ me.|than|then;5|We ate, and ___ we played.|then|than;5|That is ___ house.|our|are;5|The ___ has a black hat.|witch|which;5|I baked bread with ___.|flour|flower;5|I will see you next ___.|week|weak';
 const FORMS='1|plural|One cat, two ___.|cats|cat;1|plural|One hat, three ___.|hats|hat;2|plural|One box, two ___.|boxes|boxs;2|plural|One bus, two ___.|buses|buss;2|agree|She ___ to school.|walks|walk;2|agree|They ___ happy.|are|is;2|agree|The dog ___ loudly.|barks|bark;3|plural|One mouse, two ___.|mice|mouses;3|plural|One child, many ___.|children|childs;3|plural|One foot, two ___.|feet|foots;3|past|Yesterday I ___ to the park.|went|goed,go;3|past|Last night we ___ a movie.|saw|seed,see;3|past|She ___ a picture yesterday.|drew|drawed;3|agree|He ___ his homework.|does|do;4|plural|One baby, two ___.|babies|babys;4|plural|One leaf, many ___.|leaves|leafs;4|past|The bird ___ away.|flew|flied;4|past|I ___ my lunch.|ate|eated;4|past|We ___ in the lake.|swam|swimmed;4|compare|An elephant is ___ than a dog.|bigger|more big,biggest;4|compare|This is the ___ day of the year.|hottest|hotter,most hot;5|past|The bell ___ at noon.|rang|ringed;5|past|He ___ the ball to me.|threw|throwed;5|past|She ___ a letter.|wrote|writed;5|plural|One wolf, a pack of ___.|wolves|wolfs;5|plural|One tooth, many ___.|teeth|tooths;5|compare|That was the ___ test of all.|easiest|easier,most easy;5|agree|Neither of them ___ ready.|is|are;5|compare|She runs ___ than me.|faster|more fast';
 // parts of speech: word/n noun, /v verb, /a adjective, /d adverb; a bare word/ is none of these.
 const PARTS='1|The/ dog/n runs/v.;1|Birds/n sing/v.;1|The/ cat/n sleeps/v.;2|The/ big/a dog/n barked/v.;2|A/ red/a ball/n bounced/v.;2|My/ little/a sister/n laughed/v.;3|The/ hungry/a bear/n ate/v berries/n.;3|Tall/a trees/n sway/v in/ the/ wind/n.;3|The/ kind/a girl/n shared/v her/ snack/n.;4|The/ frog/n jumped/v quickly/d.;4|She/ sings/v loudly/d.;4|The/ tiny/a mouse/n ran/v away/d.;5|The/ old/a ship/n sailed/v slowly/d across/ the/ calm/a sea/n.;5|My/ brother/n carefully/d built/v a/ tall/a tower/n.';
 const PART_NAMES={n:'noun',v:'verb',a:'adjective',d:'adverb'};
 const PART_ASK={n:'Hop on a noun: a person, place or thing.',v:'Hop on the verb: the action word.',a:'Hop on an adjective: a describing word.',d:'Hop on the adverb: it tells how.'};
 const rows=s=>s.split(';').map(r=>r.split('|'));
 const words=s=>s.replace(/[.?!]$/,'').split(' ');
 function grammarBank(){
  const out=[];
  for(const [st,s] of rows(CAPS)){const ws=words(s),i=ws.findIndex(w=>w.startsWith('*'));const tiles=ws.map(w=>w.replace(/\*/g,''));
   out.push({skill:'caps',sub:'caps',stage:+st,ask:'Which word needs a capital letter?',sentence:s.replace(/\*/g,''),tiles,answer:[i],fixed:s.replace(/\*(\w)/,(m,c)=>c.toUpperCase()).replace(/\*/g,'')})}
  for(const [st,s,mark] of rows(ENDS))out.push({skill:'caps',sub:'end',stage:+st,ask:'How should this sentence end?',sentence:s+' ___',tiles:['.','?','!'],answer:['.','?','!'].indexOf(mark)===-1?[]:[['.','?','!'].indexOf(mark)],fixed:s+mark});
  for(const [st,s] of rows(COMMAS)){const ws=words(s),i=ws.findIndex(w=>w.endsWith('*'));
   out.push({skill:'caps',sub:'comma',stage:+st,ask:'Which word needs a comma after it?',sentence:s.replace(/\*/g,''),tiles:ws.map(w=>w.replace(/\*/g,'')),answer:[i],fixed:s.replace('*',',')})}
  for(const [st,s,right,wrong] of rows(SOUND))out.push(choice('sound','sound',+st,s,right,wrong));
  for(const [st,sub,s,right,wrong] of rows(FORMS))out.push(choice('forms',sub,+st,s,right,wrong));
  for(const [st,s] of rows(PARTS)){const ws=s.replace(/\.$/,'').split(' ').map(t=>{const [w,tag]=t.split('/');return {w,tag}});
   for(const part of ['n','v','a','d']){if(!ws.some(x=>x.tag===part))continue;if(part==='a'&&+st<2||part==='d'&&+st<4)continue;
    out.push({skill:'parts',sub:part,stage:+st,ask:PART_ASK[part],sentence:ws.map(x=>x.w).join(' ')+'.',tiles:ws.map(x=>x.w),tags:ws.map(x=>x.tag),answer:ws.map((x,i)=>x.tag===part?i:-1).filter(i=>i>=0),fixed:ws.map(x=>x.w).join(' ')+'.'})}}
  for(const g of out){g.type='grammar';g.key=`g:${g.skill}:${g.sub}:${g.sentence}`;g.text=g.fixed}
  return out;
 }
 // Sound-alike and word-form questions keep their choices in a fixed order; the page shuffles them.
 function choice(skill,sub,stage,s,right,wrong){const tiles=[right,...wrong.split(',')];return {skill,sub,stage,ask:skill==='sound'?'Which word fits?':'Which word is right?',sentence:s,tiles,answer:[0],fixed:s.replace('___',right)}}
 const grammarItems=grammarBank();
 const subName={caps:'Capital letters',end:'Ending marks (. ? !)',comma:'Commas',sound:'Sound-alike words',n:'Nouns',v:'Verbs',a:'Adjectives',d:'Adverbs',plural:'Plurals',past:'Past tense',agree:'Matching the verb (she runs, they run)',compare:'Comparing (bigger, biggest)'};

 // ----- Settings -----
 function settings(s){
  s=s||{};const stage=s.stage==='auto'||s.stage==null?'auto':stages.some(x=>x.id===+s.stage)?+s.stage:'auto';
  const sk=Array.isArray(s.skills)?skills.map(k=>k.id).filter(id=>s.skills.includes(id)):[];
  return {stage,source:sources.includes(s.source)?s.source:'both',skills:sk.length?sk:skills.map(k=>k.id)};
 }
 // The items to choose from at a word level: mostly that level, a few from the one below for review.
 function pool(mode,s,stage,custom){
  s=settings(s);
  if(mode==='spell'){
   const mine=parseList(custom),built=spellBank.filter(w=>w.stage===stage||w.stage===stage-1);
   if(s.source==='mine'&&mine.length)return mine;
   return s.source==='both'&&mine.length?built.concat(mine):built;
  }
  return grammarItems.filter(g=>s.skills.includes(g.skill)&&(g.stage===stage||g.stage===stage-1));
 }

 // ----- Mistakes -----
 const vowels='aeiouy',flips=['bd','pq','mw','nu'],sounds=['ck','cs','sz','jg','fv','kq'];
 function letterSlip(word,pos,got){
  const want=word[pos];
  if(pos>0&&want===word[pos-1])return 'double';
  if(pos===word.length-1&&want==='e')return 'silent-e';
  if(vowels.includes(want)&&vowels.includes(got))return 'vowel';
  if(flips.some(p=>p.includes(want)&&p.includes(got)))return 'flip';
  if(sounds.some(p=>p.includes(want)&&p.includes(got)))return 'sound';
  return 'other';
 }
 function mistake(item,wrong){
  if(item.type==='spell')return letterSlip(item.word,wrong.pos,wrong.got);
  if(item.skill==='parts'){const tag=item.tags[wrong];return tag?'took-'+tag:'took-other'}
  return item.sub;
 }
 const mistakeNames={double:'Missed a double letter (ll, ss, pp)','silent-e':'Left off a silent e',vowel:'Mixed up vowels (a, e, i, o, u)',flip:'Flipped letters (b and d, p and q)',sound:'Letters that sound alike (c and k, s and z)',other:'Other letters',
  caps:'Capital letters',end:'Ending marks (. ? !)',comma:'Commas',sound:'Sound-alike words',plural:'Plurals',past:'Past tense',agree:'Matching the verb',compare:'Comparing words',
  'took-n':'Picked a noun instead','took-v':'Picked a verb instead','took-a':'Picked an adjective instead','took-d':'Picked an adverb instead','took-other':'Picked a small word (the, a, in)'};

 // ----- Practice memory: the same idea as the math model -----
 // A logistic regression over a few features of each item, blended with that item's own record.
 const FEATURES={
  spell:['start','5 or more letters','8 or more letters','double letters','silent e','vowel pairs (ea, ai, oo)','letter pairs (sh, ch, th, ck)','endings (-ing, -ed, -ly, -ful)','words from our own list'],
  grammar:['start','capital letters','ending marks','commas','sound-alike words','parts of speech','word forms','harder sentences']};
 function describe(item){
  if(item.type==='spell'){const w=item.word;return [1,w.length>=5?1:0,w.length>=8?1:0,/(.)\1/.test(w)?1:0,/[^aeiou]e$/.test(w)&&w.length>3?1:0,/(ea|ai|oa|ee|oo|ou|ow|ie|ei|ay)/.test(w)?1:0,/(sh|ch|th|wh|ck|ng|ph|kn|wr)/.test(w)?1:0,/(ing|ed|ly|ful)$/.test(w)?1:0,item.custom?1:0]}
  return [1,item.sub==='caps'?1:0,item.sub==='end'?1:0,item.sub==='comma'?1:0,item.skill==='sound'?1:0,item.skill==='parts'?1:0,item.skill==='forms'?1:0,item.stage>=4?1:0];
 }
 const sigmoid=z=>1/(1+Math.exp(-z));
 function learner(s,mode){
  s=s&&typeof s==='object'?s:{};const n=FEATURES[mode].length,w0=Array(n).fill(0);w0[0]=-1.4;
  return {w:Array.isArray(s.w)&&s.w.length===n&&s.w.every(Number.isFinite)?s.w.slice():w0,n:Number.isInteger(s.n)&&s.n>=0?s.n:0,facts:s.facts&&typeof s.facts==='object'&&!Array.isArray(s.facts)?s.facts:{},log:Array.isArray(s.log)?s.log.slice(-400):[]};
 }
 function predict(m,item){const x=describe(item);return sigmoid(m.w.reduce((t,w,i)=>t+w*(x[i]||0),0))}
 function chance(m,item){const f=m.facts[item.key],prior=predict(m,item);return f?(f.ew+2*prior)/(f.es+2):prior}
 // result: {wrong:[…], hint, ms, at}. Spelling wrongs are {pos, got}; grammar wrongs are tile numbers.
 function record(m,item,result){
  const wrong=result.wrong||[],y=wrong.length?1:result.hint?.5:0,x=describe(item),err=y-predict(m,item);
  m.w=m.w.map((w,i)=>w+.2*err*(x[i]||0)-(i?.002*w:0));
  const f=m.facts[item.key]||(m.facts[item.key]={text:item.text,seen:0,missed:0,es:0,ew:0,recent:'',mistakes:{},answers:[]});
  f.seen++;if(y===1)f.missed++;f.es=f.es*.8+1;f.ew=f.ew*.8+y;f.recent=(f.recent+(y===1?'x':y?'h':'o')).slice(-5);f.last=m.n;
  for(const v of wrong){const t=mistake(item,v);f.mistakes[t]=(f.mistakes[t]||0)+1;f.answers=f.answers.concat(item.type==='spell'?`${v.got} for ${item.word[v.pos]}`:item.tiles[v]).slice(-6)}
  m.log=m.log.concat({k:item.key,y,ms:Math.round(result.ms||0),at:result.at||0}).slice(-400);m.n++;
 }
 const recentMisses=f=>f?[...f.recent.slice(-3)].filter(c=>c==='x').length:0;
 // Trickier items come up more often; recent ones rest. The castle takes the trickiest.
 function pick(m,list,o={}){
  const rng=o.rng||Math.random,recent=o.recent||[];if(!list.length)return null;
  if(o.hard){let best=null,score=-1;for(const it of list){if(list.length>3&&recent.includes(it.key))continue;const c=chance(m,it)+.001*(it.stage||0);if(c>score){best=it;score=c}}return best||list[0]}
  const w=list.map(it=>{let v=.3+3*chance(m,it);if(recent.includes(it.key))v*=list.length>3?.05:.3;if(recentMisses(m.facts[it.key]))v*=1.5;return v});
  let r=rng()*w.reduce((a,b)=>a+b,0);for(let i=0;i<list.length;i++){r-=w[i];if(r<0)return list[i]}
  return list[list.length-1];
 }
 // "Let the game choose": after each level, look at the last 9 answers since the last move.
 // Nearly all right → up a level; mostly missed → down a level. Never announced.
 function nextStage(m,stage,since){
  const recent=m.log.slice(Math.max(since||0,m.log.length-9));
  if(recent.length<9)return stage;
  const right=recent.filter(e=>e.y===0).length;
  return right>=8?Math.min(5,stage+1):right<=3?Math.max(1,stage-1):stage;
 }
 // A tip before a tricky item, aimed at the usual slip.
 function tip(m,item){
  const f=m.facts[item.key],c=chance(m,item),level=recentMisses(f)>=2?2:recentMisses(f)===1||c>=.5?1:0;
  if(!level)return {level,tip:''};
  if(item.type==='spell'){const kind=f&&Object.entries(f.mistakes).sort((a,b)=>b[1]-a[1])[0]?.[0];
   return {level,tip:kind==='double'?'Tricky one! Listen for a double letter.':kind==='silent-e'?'Tricky one! Is there a quiet e at the end?':kind==='vowel'?'Tricky one! Say it slowly and listen to the middle sound.':'Tricky one! Say it slowly, one sound at a time.'}}
  return {level,tip:'Tricky one! '+hintFor(item)};
 }
 function hintFor(item){
  if(item.skill==='caps')return item.sub==='caps'?'Names, days, months, places and the word I start with a capital.':item.sub==='end'?'Asking something? Use ?. Excited or shouting? Use !. Telling? Use a period.':'A comma goes between things in a list, or after the first part of the sentence.';
  if(item.skill==='parts')return {n:'A noun is a person, place or thing.',v:'A verb is something you do, like jump or eat.',a:'An adjective describes, like big or red.',d:'An adverb tells how, and often ends in -ly.'}[item.sub];
  if(item.skill==='sound')return 'These sound the same but mean different things. Read the whole sentence.';
  return {plural:'More than one? Some words change, like mouse → mice.',past:'Already happened? Some verbs change, like go → went.',agree:'One person: she runs. More than one: they run.',compare:'Two things: -er. Three or more: -est.'}[item.sub];
 }
 // A grown-up summary of what the memory and the model have found.
 function report(m,mode,list){
  const facts=Object.values(m.facts),tries=facts.reduce((t,f)=>t+f.seen,0),missed=facts.reduce((t,f)=>t+f.missed,0);
  const tricky=facts.filter(f=>f.missed>0).map(f=>({...f,score:(f.ew+.5)/(f.es+1)})).sort((a,b)=>b.score-a.score||b.missed-a.missed).slice(0,8).map(f=>({text:f.text,missed:f.missed,seen:f.seen,answers:f.answers,usual:Object.entries(f.mistakes).sort((a,b)=>b[1]-a[1])[0]?.[0]||null}));
  const mistakes={};for(const f of facts)for(const [t,n] of Object.entries(f.mistakes||{}))mistakes[t]=(mistakes[t]||0)+n;
  const patterns=m.n>=12?FEATURES[mode].slice(1).map((name,i)=>({name,weight:m.w[i+1]})).filter(f=>Math.abs(f.weight)>=.35).sort((a,b)=>b.weight-a.weight):[];
  const focus=(list||[]).map(it=>({text:it.text,chance:chance(m,it),seen:!!m.facts[it.key]})).sort((a,b)=>b.chance-a.chance).slice(0,5);
  return {tries,missed,firstTry:tries?Math.round(100*(tries-missed)/tries):null,tricky,mistakes,patterns,focus,learning:m.n<12};
 }
 // Extra letters for the spelling tiles: likely slips (another vowel, b/d, c/k) first, then any.
 function decoys(word,n,rng=Math.random){
  const want=new Set(),add=c=>{if(want.size<n&&c&&!word.includes(c))want.add(c)};
  const swaps={a:'e',e:'i',i:'e',o:'u',u:'o',b:'d',d:'b',c:'k',k:'c',s:'c',p:'q',m:'n',n:'m',y:'i',f:'v',g:'j'};
  for(const ch of [...word].sort(()=>rng()-.5))add(swaps[ch]);
  while(want.size<n)add('abcdefghijklmnoprstuvwy'[Math.floor(rng()*23)]);
  return [...want];
 }
 root.WordJump={stages,skills,sources,spellBank,grammarItems,parseList,settings,pool,mistake,mistakeNames,subName,FEATURES,describe,learner,predict,chance,record,pick,nextStage,tip,hintFor,report,decoys,PART_NAMES};
})(typeof window!=='undefined'?window:globalThis);
